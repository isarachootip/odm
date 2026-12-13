import type {
  DateLike,
  NumericLike,
  ProductPriceInput,
  ResolvedProductPricing,
} from "./product-pricing";

export type CampaignStatus = "ACTIVE" | "SCHEDULED" | "EXPIRED" | "INACTIVE";

export interface CampaignPricingItem {
  productId: string;
  promoPrice: NumericLike;
}

export interface CampaignScheduleLike {
  isActive: boolean;
  archivedAt?: DateLike;
  startDate: DateLike;
  endDate: DateLike;
}

export interface CampaignPricingContext extends CampaignScheduleLike {
  id: string;
  title: string;
  items: readonly CampaignPricingItem[];
}

export interface AppliedCampaignSummary {
  id: string;
  title: string;
  status: Extract<CampaignStatus, "ACTIVE" | "SCHEDULED">;
}

export interface ResolvedCampaignProductPricing extends ResolvedProductPricing {
  appliedPromotion: AppliedCampaignSummary | null;
}

const PROMOTION_TRIGGER_PATTERN =
  /^(?:(?:ดู|มี|ขอ|แสดง|เช็ค|เช็ก|รวม)?(?:สินค้า|เมนู|รายการ|อาหาร)?(?:ที่มี|ที่)?)(?:โปรโมชัน|โปรโมชั่น|โปร|promotion|promotions|promo|ส่วนลด|ลดราคา|ราคาพิเศษ|ดีลพิเศษ|แคมเปญ)(?:พิเศษ|วันนี้|ทั้งหมด)?(?:ไหม|มั้ย|บ้าง|อะไรบ้าง|ครับ|ค่ะ|คะ)?$/i;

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

export function getCampaignStatus(
  campaign: CampaignScheduleLike,
  now: Date = new Date()
): CampaignStatus {
  if (campaign.archivedAt || !campaign.isActive) return "INACTIVE";
  const nowMs = now.getTime();
  const startMs = toTimestamp(campaign.startDate);
  const endMs = toTimestamp(campaign.endDate);

  if (startMs !== null && nowMs < startMs) return "SCHEDULED";
  if (endMs !== null && nowMs > endMs) return "EXPIRED";
  return "ACTIVE";
}

export function matchesPromotionCommand(rawMessage: string): boolean {
  const normalized = rawMessage.trim().replace(/\s+/g, "");
  if (!normalized) return false;
  return PROMOTION_TRIGGER_PATTERN.test(normalized);
}

export function filterPublicBranchPromotions<
  T extends CampaignScheduleLike & { branchId: string | null; sortOrder: number }
>(promotions: readonly T[], branchId: string | null, now: Date = new Date()): T[] {
  const rank = (item: T): number => (getCampaignStatus(item, now) === "ACTIVE" ? 0 : 1);

  return promotions
    .filter((promo) => {
      const status = getCampaignStatus(promo, now);
      if (status !== "ACTIVE" && status !== "SCHEDULED") return false;
      return promo.branchId === null || (branchId !== null && promo.branchId === branchId);
    })
    .sort((a, b) => rank(a) - rank(b) || a.sortOrder - b.sortOrder);
}

function resolveFallbackPricing(product: ProductPriceInput, now: Date): ResolvedProductPricing {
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

export function resolveCampaignProductPricing(
  product: ProductPriceInput & { id: string },
  campaign: CampaignPricingContext | null | undefined,
  now: Date = new Date()
): ResolvedCampaignProductPricing {
  const regularPrice = toNumber(product.price) ?? 0;

  if (campaign) {
    const status = getCampaignStatus(campaign, now);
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
          },
        };
      }
    }
  }

  return {
    ...resolveFallbackPricing(product, now),
    appliedPromotion: null,
  };
}
