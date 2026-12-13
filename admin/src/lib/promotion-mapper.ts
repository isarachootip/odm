import type { prisma } from "@/lib/prisma";
import type { PromotionDTO } from "@/lib/promotion-rules";

export const PROMOTION_INCLUDE = {
  branch: { select: { name: true } },
  items: {
    orderBy: { sortOrder: "asc" as const },
    include: {
      product: { select: { id: true, name: true, price: true, images: true } },
    },
  },
};

export type PromotionRow = Awaited<
  ReturnType<typeof prisma.promotion.findMany<{ include: typeof PROMOTION_INCLUDE }>>
>[number];

export function mapPromotionRowToDTO(row: PromotionRow): PromotionDTO {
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
    archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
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
