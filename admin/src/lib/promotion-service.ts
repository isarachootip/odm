import { prisma } from "@/lib/prisma";
import { ensurePromotionSchema } from "@/lib/ensure-schema";
import {
  filterActivePromotions,
  filterPublicPromotions,
  type PromotionDTO,
  type ValidatedPromotionInput,
} from "@/lib/promotion-rules";
import { resolveProductPricing } from "@/lib/product-pricing";
import { mapPromotionRowToDTO, PROMOTION_INCLUDE } from "@/lib/promotion-mapper";
import { reconcileProductPromoPrices } from "@/lib/promotion-lifecycle-service";
import type { Product } from "@/types";

export async function listAllPromotions(): Promise<PromotionDTO[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: PROMOTION_INCLUDE,
  });
  return rows.map(mapPromotionRowToDTO);
}

export async function listActivePromotions(now: Date = new Date()): Promise<PromotionDTO[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    where: { isActive: true, archivedAt: null },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: PROMOTION_INCLUDE,
  });
  return filterActivePromotions(rows, now).map(mapPromotionRowToDTO);
}

export async function listPublicPromotions(now: Date = new Date()): Promise<PromotionDTO[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    where: { isActive: true, archivedAt: null },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: PROMOTION_INCLUDE,
  });
  return filterPublicPromotions(rows, now).map(mapPromotionRowToDTO);
}

export async function getPromotionById(id: string): Promise<PromotionDTO | null> {
  await ensurePromotionSchema();
  const row = await prisma.promotion.findUnique({
    where: { id },
    include: PROMOTION_INCLUDE,
  });
  return row ? mapPromotionRowToDTO(row) : null;
}

export async function getPromotionsByIds(ids: readonly string[]): Promise<PromotionDTO[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    where: { id: { in: [...ids] } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: PROMOTION_INCLUDE,
  });
  return rows.map(mapPromotionRowToDTO);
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

  return mapPromotionRowToDTO(created);
}

export async function updatePromotion(
  id: string,
  data: ValidatedPromotionInput
): Promise<PromotionDTO> {
  await ensurePromotionSchema();
  const { items, ...scalarData } = data;

  const updated = await prisma.$transaction(async (tx) => {
    const prevItems = await tx.promotionItem.findMany({
      where: { promotionId: id },
      select: { productId: true },
    });
    await tx.promotionItem.deleteMany({ where: { promotionId: id } });
    const promo = await tx.promotion.update({
      where: { id },
      data: {
        ...scalarData,
        archivedAt: scalarData.isActive ? null : undefined,
        items: items.length > 0 ? { create: items } : undefined,
      },
      include: PROMOTION_INCLUDE,
    });
    const affectedIds = [
      ...prevItems.map((i) => i.productId),
      ...items.map((i) => i.productId),
    ];
    await reconcileProductPromoPrices(tx, affectedIds);
    return promo;
  });

  return mapPromotionRowToDTO(updated);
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
