import { prisma } from "./db";
import { ensurePromotionSchema } from "./ensure-schema";
import { buildActiveProductBranchWhere } from "./branch-catalog-visibility";
import { filterPublicBranchPromotions, getCampaignStatus } from "./campaign-pricing";
import {
  buildUnifiedPromotionCatalog,
  type UnifiedPromotionCatalog,
} from "./promotion-catalog-resolver";

const PRODUCT_PROMO_SELECT = {
  id: true,
  name: true,
  price: true,
  promotionPrice: true,
  promotionStart: true,
  promotionEnd: true,
  images: true,
  specifications: true,
  isActive: true,
} as const;

const PROMOTION_INCLUDE = {
  items: {
    orderBy: { sortOrder: "asc" as const },
    include: {
      product: {
        select: PRODUCT_PROMO_SELECT,
      },
    },
  },
};

export type LinePromotionRecord = Awaited<
  ReturnType<typeof prisma.promotion.findMany<{ include: typeof PROMOTION_INCLUDE }>>
>[number];

export type LineDiscountedProductRecord = Awaited<
  ReturnType<typeof prisma.product.findMany<{ select: typeof PRODUCT_PROMO_SELECT }>>
>[number];

export type LineUnifiedPromotionCatalog = UnifiedPromotionCatalog<
  LinePromotionRecord,
  LineDiscountedProductRecord
>;

function buildBranchPromotionInclude(branchId: string | null) {
  return {
    items: {
      where: {
        product: branchId ? buildActiveProductBranchWhere(branchId) : { isActive: true },
      },
      orderBy: { sortOrder: "asc" as const },
      include: {
        product: {
          select: PRODUCT_PROMO_SELECT,
        },
      },
    },
  };
}

export async function listPublicLinePromotions(
  branchId: string | null,
  now: Date = new Date()
): Promise<LinePromotionRecord[]> {
  await ensurePromotionSchema();
  const rows = await prisma.promotion.findMany({
    where: { isActive: true, archivedAt: null },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: buildBranchPromotionInclude(branchId),
  });

  return filterPublicBranchPromotions(rows, branchId, now);
}

export async function listActiveBranchCampaigns(
  branchId: string | null,
  now: Date = new Date()
): Promise<LinePromotionRecord[]> {
  const publicPromotions = await listPublicLinePromotions(branchId, now);
  return publicPromotions.filter((promo) => getCampaignStatus(promo, now) === "ACTIVE");
}

export async function listStandaloneDiscountedProductsForBranch(
  branchId: string
): Promise<LineDiscountedProductRecord[]> {
  await ensurePromotionSchema();
  return prisma.product.findMany({
    where: {
      AND: [
        buildActiveProductBranchWhere(branchId),
        { promotionPrice: { not: null } },
      ],
    },
    orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
    select: PRODUCT_PROMO_SELECT,
  });
}

export async function getUnifiedLinePromotionCatalog(
  branchId: string,
  now: Date = new Date()
): Promise<LineUnifiedPromotionCatalog> {
  const [campaigns, standaloneProducts] = await Promise.all([
    listPublicLinePromotions(branchId, now),
    listStandaloneDiscountedProductsForBranch(branchId),
  ]);

  return buildUnifiedPromotionCatalog({
    campaigns,
    standaloneProducts,
    now,
  });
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
