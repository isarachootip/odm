import { prisma } from "@/lib/prisma";
import { ensurePromotionSchema } from "@/lib/ensure-schema";
import {
  filterActivePromotions,
  filterPublicPromotions,
  type PromotionDTO,
  type ValidatedPromotionInput,
} from "@/lib/promotion-rules";
import { resolveProductPricing } from "@/lib/product-pricing";
import type { Product } from "@/types";

const PROMOTION_INCLUDE = {
  branch: { select: { name: true } },
  items: {
    orderBy: { sortOrder: "asc" as const },
    include: {
      product: { select: { id: true, name: true, price: true, images: true } },
    },
  },
};

type PromotionRow = Awaited<
  ReturnType<typeof prisma.promotion.findMany<{ include: typeof PROMOTION_INCLUDE }>>
>[number];

function mapToDTO(row: PromotionRow): PromotionDTO {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    badgeText: row.badgeText,
    bannerTitle: row.bannerTitle,
    description: row.description,
    footerText: row.footerText,
    lineOrderUrl: row.lineOrderUrl,
    imageUrl: row.imageUrl,
    actionLabel: row.actionLabel,
    actionUrl: row.actionUrl,
    startDate: row.startDate ? row.startDate.toISOString() : null,
    endDate: row.endDate ? row.endDate.toISOString() : null,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    branchId: row.branchId,
    branchName: row.branch?.name ?? null,
    items: row.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.product.name,
      productImage: item.product.images[0] || "/placeholder.jpg",
      regularPrice: Number(item.product.price),
      promoPrice: Number(item.promoPrice),
      sortOrder: item.sortOrder,
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listAllPromotions(): Promise<PromotionDTO[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: PROMOTION_INCLUDE,
  });
  return rows.map(mapToDTO);
}

export async function listActivePromotions(now: Date = new Date()): Promise<PromotionDTO[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: PROMOTION_INCLUDE,
  });
  return filterActivePromotions(rows, now).map(mapToDTO);
}

export async function listPublicPromotions(now: Date = new Date()): Promise<PromotionDTO[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: PROMOTION_INCLUDE,
  });
  return filterPublicPromotions(rows, now).map(mapToDTO);
}

export async function getPromotionById(id: string): Promise<PromotionDTO | null> {
  await ensurePromotionSchema();
  const row = await prisma.promotion.findUnique({
    where: { id },
    include: PROMOTION_INCLUDE,
  });
  return row ? mapToDTO(row) : null;
}

export async function getPromotionsByIds(ids: readonly string[]): Promise<PromotionDTO[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    where: { id: { in: [...ids] } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: PROMOTION_INCLUDE,
  });
  return rows.map(mapToDTO);
}

async function syncLinkedProductPrices(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  isActive: boolean,
  startDate: Date | null,
  endDate: Date | null,
  items: ValidatedPromotionInput["items"]
): Promise<void> {
  if (!isActive || items.length === 0) return;
  for (const item of items) {
    await tx.product.update({
      where: { id: item.productId },
      data: {
        promotionPrice: item.promoPrice,
        promotionStart: startDate,
        promotionEnd: endDate,
      },
    });
  }
}

export async function createPromotion(data: ValidatedPromotionInput): Promise<PromotionDTO> {
  await ensurePromotionSchema();
  const { items, ...scalarData } = data;

  const created = await prisma.$transaction(async (tx) => {
    const promo = await tx.promotion.create({
      data: { ...scalarData, items: items.length > 0 ? { create: items } : undefined },
      include: PROMOTION_INCLUDE,
    });
    await syncLinkedProductPrices(tx, scalarData.isActive, scalarData.startDate, scalarData.endDate, items);
    return promo;
  });

  return mapToDTO(created);
}

export async function updatePromotion(
  id: string,
  data: ValidatedPromotionInput
): Promise<PromotionDTO> {
  await ensurePromotionSchema();
  const { items, ...scalarData } = data;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.promotionItem.deleteMany({ where: { promotionId: id } });
    const promo = await tx.promotion.update({
      where: { id },
      data: { ...scalarData, items: items.length > 0 ? { create: items } : undefined },
      include: PROMOTION_INCLUDE,
    });
    await syncLinkedProductPrices(tx, scalarData.isActive, scalarData.startDate, scalarData.endDate, items);
    return promo;
  });

  return mapToDTO(updated);
}

export async function deletePromotion(id: string): Promise<void> {
  await ensurePromotionSchema();
  await prisma.promotion.delete({ where: { id } });
}

export async function listDiscountedProducts(now: Date = new Date()): Promise<Product[]> {
  await ensurePromotionSchema();
  const rows = await prisma.product.findMany({
    where: { isActive: true, promotionPrice: { not: null } },
    orderBy: { updatedAt: "desc" },
    include: { Category: true },
  });

  return rows
    .map((p) => ({ p, pricing: resolveProductPricing(p, now) }))
    .filter(({ pricing }) => pricing.isOnPromotion)
    .map(({ p, pricing }) => ({
      id: p.id,
      name: p.name,
      description: p.description ?? undefined,
      price: pricing.regularPrice,
      salePrice: pricing.salePrice,
      category: p.Category?.name ?? "Promotion",
      inStock: p.inventory > 0,
      images: p.images.length > 0 ? p.images : ["/placeholder.jpg"],
      availableDays: p.availableDays ?? [],
    }));
}
