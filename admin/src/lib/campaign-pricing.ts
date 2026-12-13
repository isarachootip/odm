import type {
  DateLike,
  NumericLike,
  ProductPriceInput,
  ResolvedProductPricing,
} from "./product-pricing";
import type { PromotionStatus } from "./promotion-types";

export interface CampaignPricingItem {
  productId: string;
  promoPrice: NumericLike;
}

export interface CampaignPricingContext {
  id: string;
  title: string;
  isActive: boolean;
  archivedAt?: DateLike;
  startDate: DateLike;
  endDate: DateLike;
  items: readonly CampaignPricingItem[];
}

export interface AppliedPromotionSummary {
  id: string;
  title: string;
  status: Extract<PromotionStatus, "ACTIVE" | "SCHEDULED">;
  startDate: string | null;
  endDate: string | null;
}

export interface ResolvedCampaignProductPricing extends ResolvedProductPricing {
  appliedPromotion: AppliedPromotionSummary | null;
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

function toIsoStringOrNull(value: DateLike): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function computeCampaignStatus(
  campaign: Pick<CampaignPricingContext, "isActive" | "archivedAt" | "startDate" | "endDate">,
  now: Date
): PromotionStatus {
  if (campaign.archivedAt || !campaign.isActive) return "INACTIVE";
  const nowMs = now.getTime();
  const startMs = toTimestamp(campaign.startDate);
  const endMs = toTimestamp(campaign.endDate);

  if (startMs !== null && nowMs < startMs) return "SCHEDULED";
  if (endMs !== null && nowMs > endMs) return "EXPIRED";
  return "ACTIVE";
}

function resolveFallbackProductPricing(
  product: ProductPriceInput,
  now: Date
): ResolvedProductPricing {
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

  return {
    regularPrice,
    effectivePrice: promoPrice,
    salePrice: promoPrice,
    isOnPromotion: true,
  };
}

/**
 * Resolves product pricing when opened or ordered from a Promotion campaign.
 * Allows both ACTIVE and SCHEDULED (pre-order) campaigns that include the product,
 * while strictly rejecting INACTIVE/EXPIRED campaigns or non-discounted prices.
 */
export function resolveCampaignProductPricing(
  product: ProductPriceInput & { id: string },
  campaign: CampaignPricingContext | null | undefined,
  now: Date = new Date()
): ResolvedCampaignProductPricing {
  const regularPrice = toNumber(product.price) ?? 0;

  if (campaign) {
    const status = computeCampaignStatus(campaign, now);
    if (status === "ACTIVE" || status === "SCHEDULED") {
      const matched = campaign.items.find((item) => item.productId === product.id);
      const campaignPrice = matched ? toNumber(matched.promoPrice) : null;

      if (campaignPrice !== null && campaignPrice >= 0 && campaignPrice < regularPrice) {
        return {
          regularPrice,
          effectivePrice: campaignPrice,
          salePrice: campaignPrice,
          isOnPromotion: true,
          appliedPromotion: {
            id: campaign.id,
            title: campaign.title,
            status,
            startDate: toIsoStringOrNull(campaign.startDate),
            endDate: toIsoStringOrNull(campaign.endDate),
          },
        };
      }
    }
  }

  return {
    ...resolveFallbackProductPricing(product, now),
    appliedPromotion: null,
  };
}

export function buildCampaignProductHref(productId: string, promotionId: string): string {
  return `/product/${encodeURIComponent(productId)}?promotionId=${encodeURIComponent(promotionId)}`;
}

export function appendPromotionIdToActionUrl(actionUrl: string, promotionId: string): string {
  const trimmed = actionUrl.trim();
  if (!trimmed || /^https?:\/\//i.test(trimmed)) return trimmed;
  if (!/^\/product\/[^/?#]+/i.test(trimmed)) return trimmed;
  if (/[?&]promotionId=/i.test(trimmed)) return trimmed;

  const separator = trimmed.includes("?") ? "&" : "?";
  return `${trimmed}${separator}promotionId=${encodeURIComponent(promotionId)}`;
}

export function buildCartItemKey(
  productId: string,
  selectedOptions?: Record<string, string | string[]>,
  promotionId?: string
): string {
  const normalizedOptions = selectedOptions
    ? JSON.stringify(
        Object.keys(selectedOptions)
          .sort()
          .reduce<Record<string, string | string[]>>((acc, key) => {
            const val = selectedOptions[key];
            acc[key] = Array.isArray(val) ? [...val].sort() : val;
            return acc;
          }, {})
      )
    : "{}";

  return `${productId}::promo:${promotionId?.trim() || "none"}::${normalizedOptions}`;
}
