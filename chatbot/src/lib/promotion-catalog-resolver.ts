import type {
  CampaignPricingContext,
  CampaignStatus,
  ResolvedCampaignProductPricing,
} from "./campaign-pricing";
import type {
  DateLike,
  NumericLike,
  ProductPriceInput,
  ResolvedProductPricing,
} from "./product-pricing";

export interface BranchCampaignLike extends CampaignPricingContext {
  branchId: string | null;
  sortOrder: number;
  imageUrl?: string | null;
}

export interface PromoCatalogProductLike extends ProductPriceInput {
  id: string;
  name: string;
  images: string[];
  specifications: unknown;
  isActive: boolean;
}

export interface ResolvedBranchProductPricing extends ResolvedCampaignProductPricing {
  promotionBadge: string | undefined;
}

export interface StandalonePromotionalProduct<
  TProduct extends PromoCatalogProductLike = PromoCatalogProductLike
> {
  product: TProduct;
  pricing: ResolvedProductPricing;
}

export interface UnifiedPromotionCatalog<
  TCampaign extends BranchCampaignLike,
  TProduct extends PromoCatalogProductLike
> {
  campaigns: TCampaign[];
  standaloneProducts: StandalonePromotionalProduct<TProduct>[];
  totalProductCount: number;
  hasPromotions: boolean;
  featuredImageUrl: string | null;
}

function toNumber(value: NumericLike): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = typeof value === "number" ? value : Number(value.toString());
  return Number.isFinite(num) ? num : null;
}

function toTimestamp(value: DateLike): number | null {
  if (!value) return null;
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(ms) ? null : ms;
}

function resolveStatus(campaign: CampaignPricingContext, now: Date): CampaignStatus {
  if (campaign.archivedAt || !campaign.isActive) return "INACTIVE";
  const nowMs = now.getTime();
  const startMs = toTimestamp(campaign.startDate);
  const endMs = toTimestamp(campaign.endDate);
  if (startMs !== null && nowMs < startMs) return "SCHEDULED";
  if (endMs !== null && nowMs > endMs) return "EXPIRED";
  return "ACTIVE";
}

function resolveStandalonePricing(product: ProductPriceInput, now: Date): ResolvedProductPricing {
  const regularPrice = toNumber(product.price) ?? 0;
  const promoPrice = toNumber(product.promotionPrice);

  if (promoPrice === null || promoPrice < 0 || promoPrice >= regularPrice) {
    return { regularPrice, effectivePrice: regularPrice, salePrice: undefined, isOnPromotion: false };
  }

  const nowMs = now.getTime();
  const startMs = toTimestamp(product.promotionStart);
  const endMs = toTimestamp(product.promotionEnd);

  if ((startMs !== null && nowMs < startMs) || (endMs !== null && nowMs > endMs)) {
    return { regularPrice, effectivePrice: regularPrice, salePrice: undefined, isOnPromotion: false };
  }

  return { regularPrice, effectivePrice: promoPrice, salePrice: promoPrice, isOnPromotion: true };
}

function matchCampaignPrice(
  productId: string,
  regularPrice: number,
  campaign: CampaignPricingContext,
  allowScheduled: boolean,
  now: Date
): ResolvedBranchProductPricing | null {
  const status = resolveStatus(campaign, now);
  if (status !== "ACTIVE" && !(allowScheduled && status === "SCHEDULED")) {
    return null;
  }

  const matched = campaign.items.find((item) => item.productId === productId);
  const campaignPrice = matched ? toNumber(matched.promoPrice) : null;
  if (campaignPrice === null || campaignPrice < 0 || campaignPrice >= regularPrice) {
    return null;
  }

  return {
    regularPrice,
    effectivePrice: campaignPrice,
    salePrice: campaignPrice,
    isOnPromotion: true,
    appliedPromotion: {
      id: campaign.id,
      title: campaign.title,
      status,
    },
    promotionBadge:
      status === "SCHEDULED"
        ? `🕒 สั่งล่วงหน้าราคาโปร • ${campaign.title}`
        : `🔥 โปรโมชัน • ${campaign.title}`,
  };
}

export function resolveProductBranchPromotionPricing(params: {
  product: ProductPriceInput & { id: string };
  activeCampaigns: readonly BranchCampaignLike[];
  explicitCampaign?: CampaignPricingContext | null;
  branchId: string | null;
  now?: Date;
}): ResolvedBranchProductPricing {
  const { product, activeCampaigns, explicitCampaign, branchId, now = new Date() } = params;
  const regularPrice = toNumber(product.price) ?? 0;

  if (explicitCampaign) {
    const explicit = matchCampaignPrice(product.id, regularPrice, explicitCampaign, true, now);
    if (explicit) return explicit;
  }

  const prioritizedCampaigns = [...activeCampaigns]
    .filter((campaign) => campaign.branchId === null || (branchId !== null && campaign.branchId === branchId))
    .sort((a, b) => {
      const aBranchRank = branchId !== null && a.branchId === branchId ? 0 : 1;
      const bBranchRank = branchId !== null && b.branchId === branchId ? 0 : 1;
      return aBranchRank - bBranchRank || a.sortOrder - b.sortOrder;
    });

  for (const campaign of prioritizedCampaigns) {
    const matched = matchCampaignPrice(product.id, regularPrice, campaign, false, now);
    if (matched) return matched;
  }

  const fallback = resolveStandalonePricing(product, now);
  return {
    ...fallback,
    appliedPromotion: null,
    promotionBadge: fallback.isOnPromotion ? "🔥 สินค้าลดราคาพิเศษ" : undefined,
  };
}

export function buildUnifiedPromotionCatalog<
  TCampaign extends BranchCampaignLike,
  TProduct extends PromoCatalogProductLike
>(params: {
  campaigns: readonly TCampaign[];
  standaloneProducts: readonly TProduct[];
  now?: Date;
}): UnifiedPromotionCatalog<TCampaign, TProduct> {
  const { campaigns, standaloneProducts, now = new Date() } = params;
  const campaignProductIds = new Set<string>();

  for (const campaign of campaigns) {
    for (const item of campaign.items) {
      campaignProductIds.add(item.productId);
    }
  }

  const filteredStandalone: StandalonePromotionalProduct<TProduct>[] = [];
  for (const product of standaloneProducts) {
    if (!product.isActive || campaignProductIds.has(product.id)) continue;
    const pricing = resolveStandalonePricing(product, now);
    if (!pricing.isOnPromotion) continue;
    filteredStandalone.push({ product, pricing });
  }

  const totalProductCount = campaignProductIds.size + filteredStandalone.length;
  const firstCampaignImage = campaigns.find((c) => c.imageUrl?.trim())?.imageUrl ?? null;
  const firstProductImage =
    filteredStandalone.find((entry) => entry.product.images.length > 0)?.product.images[0] ?? null;

  return {
    campaigns: [...campaigns],
    standaloneProducts: filteredStandalone,
    totalProductCount,
    hasPromotions: campaigns.length > 0 || filteredStandalone.length > 0,
    featuredImageUrl: firstCampaignImage ?? firstProductImage,
  };
}
