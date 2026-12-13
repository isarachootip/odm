import { prisma } from "@/lib/prisma";
import { ensurePromotionSchema } from "@/lib/ensure-schema";
import {
  filterActivePromotions,
  type PromotionDTO,
  type ValidatedPromotionInput,
} from "@/lib/promotion-rules";
import type { Product } from "@/types";

interface PromotionWithBranch {
  id: string;
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  description: string | null;
  imageUrl: string;
  actionLabel: string;
  actionUrl: string | null;
  startDate: Date | null;
  endDate: Date | null;
  isActive: boolean;
  sortOrder: number;
  branchId: string | null;
  branch: { name: string } | null;
  createdAt: Date;
  updatedAt: Date;
}

function mapToDTO(row: PromotionWithBranch): PromotionDTO {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    badgeText: row.badgeText,
    description: row.description,
    imageUrl: row.imageUrl,
    actionLabel: row.actionLabel,
    actionUrl: row.actionUrl,
    startDate: row.startDate ? row.startDate.toISOString() : null,
    endDate: row.endDate ? row.endDate.toISOString() : null,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    branchId: row.branchId,
    branchName: row.branch?.name ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listAllPromotions(): Promise<PromotionDTO[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: { branch: { select: { name: true } } },
  });
  return rows.map(mapToDTO);
}

export async function listActivePromotions(now: Date = new Date()): Promise<PromotionDTO[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: { branch: { select: { name: true } } },
  });
  return filterActivePromotions(rows, now).map(mapToDTO);
}

export async function getPromotionById(id: string): Promise<PromotionDTO | null> {
  await ensurePromotionSchema();
  const row = await prisma.promotion.findUnique({
    where: { id },
    include: { branch: { select: { name: true } } },
  });
  return row ? mapToDTO(row) : null;
}

export async function getPromotionsByIds(ids: readonly string[]): Promise<PromotionDTO[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    where: { id: { in: [...ids] } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: { branch: { select: { name: true } } },
  });
  return rows.map(mapToDTO);
}

export async function createPromotion(data: ValidatedPromotionInput): Promise<PromotionDTO> {
  await ensurePromotionSchema();
  const row = await prisma.promotion.create({
    data,
    include: { branch: { select: { name: true } } },
  });
  return mapToDTO(row);
}

export async function updatePromotion(
  id: string,
  data: ValidatedPromotionInput
): Promise<PromotionDTO> {
  await ensurePromotionSchema();
  const row = await prisma.promotion.update({
    where: { id },
    data,
    include: { branch: { select: { name: true } } },
  });
  return mapToDTO(row);
}

export async function deletePromotion(id: string): Promise<void> {
  await ensurePromotionSchema();
  await prisma.promotion.delete({ where: { id } });
}

export async function listDiscountedProducts(now: Date = new Date()): Promise<Product[]> {
  await ensurePromotionSchema();
  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      promotionPrice: { not: null },
      AND: [
        { OR: [{ promotionStart: null }, { promotionStart: { lte: now } }] },
        { OR: [{ promotionEnd: null }, { promotionEnd: { gte: now } }] },
      ],
    },
    orderBy: { updatedAt: "desc" },
    include: { Category: true },
  });

  return rows
    .filter((p) => p.promotionPrice !== null && Number(p.promotionPrice) < Number(p.price))
    .map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description ?? undefined,
      price: Number(p.price),
      salePrice: p.promotionPrice ? Number(p.promotionPrice) : undefined,
      category: p.Category?.name ?? "Promotion",
      inStock: p.inventory > 0,
      images: p.images.length > 0 ? p.images : ["/placeholder.jpg"],
      availableDays: p.availableDays ?? [],
    }));
}
