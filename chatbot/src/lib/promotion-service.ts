import { prisma } from "./db";
import { ensurePromotionSchema } from "./ensure-schema";
import { filterPublicBranchPromotions } from "./campaign-pricing";

const PROMOTION_INCLUDE = {
  items: {
    orderBy: { sortOrder: "asc" as const },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          price: true,
          promotionPrice: true,
          promotionStart: true,
          promotionEnd: true,
          images: true,
          specifications: true,
          isActive: true,
        },
      },
    },
  },
};

export type LinePromotionRecord = Awaited<
  ReturnType<typeof prisma.promotion.findMany<{ include: typeof PROMOTION_INCLUDE }>>
>[number];

export async function listPublicLinePromotions(
  branchId: string | null,
  now: Date = new Date()
): Promise<LinePromotionRecord[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    where: { isActive: true, archivedAt: null },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: PROMOTION_INCLUDE,
  });

  return filterPublicBranchPromotions(rows, branchId, now);
}

export async function getPromotionForLine(
  promotionId: string | null | undefined
): Promise<LinePromotionRecord | null> {
  const trimmed = promotionId?.trim();
  if (!trimmed) return null;

  await ensurePromotionSchema();
  return prisma.promotion.findUnique({
    where: { id: trimmed },
    include: PROMOTION_INCLUDE,
  });
}
