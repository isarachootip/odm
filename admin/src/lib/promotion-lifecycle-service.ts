import { prisma } from "@/lib/prisma";
import { ensurePromotionSchema } from "@/lib/ensure-schema";
import { getPromotionStatus, type PromotionDTO } from "@/lib/promotion-rules";
import { mapPromotionRowToDTO, PROMOTION_INCLUDE } from "@/lib/promotion-mapper";

type PromotionTx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

export async function reconcileProductPromoPrices(
  tx: PromotionTx,
  productIds: readonly string[],
  now: Date = new Date()
): Promise<void> {
  const uniqueIds = [...new Set(productIds)];
  if (uniqueIds.length === 0) return;

  const activeItems = await tx.promotionItem.findMany({
    where: {
      productId: { in: uniqueIds },
      promotion: { isActive: true, archivedAt: null },
    },
    include: {
      promotion: {
        select: {
          isActive: true,
          archivedAt: true,
          startDate: true,
          endDate: true,
          sortOrder: true,
          updatedAt: true,
        },
      },
    },
    orderBy: [{ promotion: { sortOrder: "asc" } }, { promotion: { updatedAt: "desc" } }],
  });

  const bestByProduct = new Map<
    string,
    { promoPrice: typeof activeItems[number]["promoPrice"]; startDate: Date | null; endDate: Date | null }
  >();

  for (const item of activeItems) {
    if (bestByProduct.has(item.productId)) continue;
    const status = getPromotionStatus(item.promotion, now);
    if (status === "ACTIVE" || status === "SCHEDULED") {
      bestByProduct.set(item.productId, {
        promoPrice: item.promoPrice,
        startDate: item.promotion.startDate,
        endDate: item.promotion.endDate,
      });
    }
  }

  for (const productId of uniqueIds) {
    const replacement = bestByProduct.get(productId);
    if (replacement) {
      await tx.product.update({
        where: { id: productId },
        data: {
          promotionPrice: replacement.promoPrice,
          promotionStart: replacement.startDate,
          promotionEnd: replacement.endDate,
        },
      });
    } else {
      await tx.product.update({
        where: { id: productId },
        data: {
          promotionPrice: null,
          promotionStart: null,
          promotionEnd: null,
        },
      });
    }
  }
}

export async function archivePromotion(id: string): Promise<PromotionDTO | null> {
  await ensurePromotionSchema();

  const archived = await prisma.$transaction(async (tx) => {
    const existing = await tx.promotion.findUnique({
      where: { id },
      include: { items: { select: { productId: true } } },
    });
    if (!existing) return null;

    const updated = await tx.promotion.update({
      where: { id },
      data: { isActive: false, archivedAt: new Date() },
      include: PROMOTION_INCLUDE,
    });

    await reconcileProductPromoPrices(
      tx,
      existing.items.map((item) => item.productId)
    );

    return updated;
  });

  return archived ? mapPromotionRowToDTO(archived) : null;
}

export async function restorePromotion(id: string): Promise<PromotionDTO | null> {
  await ensurePromotionSchema();

  const restored = await prisma.$transaction(async (tx) => {
    const existing = await tx.promotion.findUnique({
      where: { id },
      include: { items: { select: { productId: true } } },
    });
    if (!existing) return null;

    const updated = await tx.promotion.update({
      where: { id },
      data: { archivedAt: null, isActive: true },
      include: PROMOTION_INCLUDE,
    });

    await reconcileProductPromoPrices(
      tx,
      existing.items.map((item) => item.productId)
    );

    return updated;
  });

  return restored ? mapPromotionRowToDTO(restored) : null;
}
