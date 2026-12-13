import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  appendPromotionIdToActionUrl,
  buildCampaignProductHref,
  buildCartItemKey,
  resolveCampaignProductPricing,
} from "./campaign-pricing.ts";

describe("campaign-pricing", () => {
  const now = new Date("2026-12-13T13:30:00.000Z");

  const baseProduct = {
    id: "prod-pork",
    price: 50,
    promotionPrice: 30,
    promotionStart: new Date("2026-12-14T00:00:00.000Z"),
    promotionEnd: new Date("2026-12-15T23:59:59.000Z"),
  };

  it("applies campaign promoPrice for SCHEDULED (pre-order) campaign clicked from Promotion", () => {
    const scheduledCampaign = {
      id: "promo-1415",
      title: "14-15 ธันวา",
      isActive: true,
      startDate: new Date("2026-12-14T00:00:00.000Z"),
      endDate: new Date("2026-12-15T23:59:59.000Z"),
      items: [
        { productId: "prod-pork", promoPrice: 30 },
        { productId: "prod-menchi", promoPrice: 30 },
      ],
    };

    const res = resolveCampaignProductPricing(baseProduct, scheduledCampaign, now);

    assert.equal(res.regularPrice, 50);
    assert.equal(res.effectivePrice, 30);
    assert.equal(res.salePrice, 30);
    assert.equal(res.isOnPromotion, true);
    assert.equal(res.appliedPromotion?.id, "promo-1415");
    assert.equal(res.appliedPromotion?.title, "14-15 ธันวา");
    assert.equal(res.appliedPromotion?.status, "SCHEDULED");
  });

  it("applies campaign promoPrice for ACTIVE campaign even if product has no synced promotionPrice", () => {
    const activeNow = new Date("2026-12-14T12:00:00.000Z");
    const unsyncedProduct = { id: "prod-pork", price: 50, promotionPrice: null };
    const activeCampaign = {
      id: "promo-1415",
      title: "14-15 ธันวา",
      isActive: true,
      startDate: new Date("2026-12-14T00:00:00.000Z"),
      endDate: new Date("2026-12-15T23:59:59.000Z"),
      items: [{ productId: "prod-pork", promoPrice: 30 }],
    };

    const res = resolveCampaignProductPricing(unsyncedProduct, activeCampaign, activeNow);

    assert.equal(res.effectivePrice, 30);
    assert.equal(res.salePrice, 30);
    assert.equal(res.isOnPromotion, true);
    assert.equal(res.appliedPromotion?.status, "ACTIVE");
  });

  it("rejects EXPIRED or INACTIVE campaign and falls back to regular product pricing", () => {
    const expiredCampaign = {
      id: "promo-old",
      title: "โปรเก่า",
      isActive: true,
      startDate: new Date("2026-12-01T00:00:00.000Z"),
      endDate: new Date("2026-12-10T23:59:59.000Z"),
      items: [{ productId: "prod-pork", promoPrice: 20 }],
    };

    const inactiveCampaign = {
      id: "promo-off",
      title: "โปรปิดแล้ว",
      isActive: false,
      startDate: null,
      endDate: null,
      items: [{ productId: "prod-pork", promoPrice: 20 }],
    };

    const resExpired = resolveCampaignProductPricing(baseProduct, expiredCampaign, now);
    assert.equal(resExpired.effectivePrice, 50);
    assert.equal(resExpired.salePrice, undefined);
    assert.equal(resExpired.isOnPromotion, false);
    assert.equal(resExpired.appliedPromotion, null);

    const resInactive = resolveCampaignProductPricing(baseProduct, inactiveCampaign, now);
    assert.equal(resInactive.effectivePrice, 50);
    assert.equal(resInactive.salePrice, undefined);
    assert.equal(resInactive.isOnPromotion, false);
    assert.equal(resInactive.appliedPromotion, null);
  });

  it("rejects campaign if product is not in campaign items or promoPrice >= regularPrice", () => {
    const otherCampaign = {
      id: "promo-other",
      title: "โปรอื่น",
      isActive: true,
      startDate: null,
      endDate: null,
      items: [{ productId: "prod-other", promoPrice: 25 }],
    };
    const resMissing = resolveCampaignProductPricing(baseProduct, otherCampaign, now);
    assert.equal(resMissing.effectivePrice, 50);
    assert.equal(resMissing.appliedPromotion, null);

    const higherPriceCampaign = {
      id: "promo-bad-price",
      title: "ราคาแพงกว่าปกติ",
      isActive: true,
      startDate: null,
      endDate: null,
      items: [{ productId: "prod-pork", promoPrice: 55 }],
    };
    const resHigher = resolveCampaignProductPricing(baseProduct, higherPriceCampaign, now);
    assert.equal(resHigher.effectivePrice, 50);
    assert.equal(resHigher.appliedPromotion, null);
  });

  it("falls back to standard date-aware product pricing when no campaign is provided", () => {
    const resBeforeStart = resolveCampaignProductPricing(baseProduct, null, now);
    assert.equal(resBeforeStart.effectivePrice, 50);
    assert.equal(resBeforeStart.isOnPromotion, false);

    const activeNow = new Date("2026-12-14T10:00:00.000Z");
    const resDuringWindow = resolveCampaignProductPricing(baseProduct, null, activeNow);
    assert.equal(resDuringWindow.effectivePrice, 30);
    assert.equal(resDuringWindow.salePrice, 30);
    assert.equal(resDuringWindow.isOnPromotion, true);
    assert.equal(resDuringWindow.appliedPromotion, null);
  });

  it("builds campaign product URLs and enriches /product actionUrls safely", () => {
    assert.equal(
      buildCampaignProductHref("prod-1", "promo-1415"),
      "/product/prod-1?promotionId=promo-1415"
    );
    assert.equal(
      appendPromotionIdToActionUrl("/product/prod-1", "promo-1415"),
      "/product/prod-1?promotionId=promo-1415"
    );
    assert.equal(
      appendPromotionIdToActionUrl("/product/prod-1?ref=line", "promo-1415"),
      "/product/prod-1?ref=line&promotionId=promo-1415"
    );
    assert.equal(
      appendPromotionIdToActionUrl("/product/prod-1?promotionId=existing", "promo-1415"),
      "/product/prod-1?promotionId=existing"
    );
    assert.equal(
      appendPromotionIdToActionUrl("/promotions/promo-1415", "promo-1415"),
      "/promotions/promo-1415"
    );
    assert.equal(
      appendPromotionIdToActionUrl("https://lin.ee/zHNI1PO", "promo-1415"),
      "https://lin.ee/zHNI1PO"
    );
  });

  it("generates distinct deterministic cart item keys for regular vs promotion items", () => {
    const regularKey = buildCartItemKey("prod-pork", { ระดับความเผ็ด: "เผ็ดน้อย" });
    const promoKey = buildCartItemKey("prod-pork", { ระดับความเผ็ด: "เผ็ดน้อย" }, "promo-1415");
    const promoKeySameOrder = buildCartItemKey("prod-pork", { ระดับความเผ็ด: "เผ็ดน้อย" }, "promo-1415");

    assert.notEqual(regularKey, promoKey);
    assert.equal(promoKey, promoKeySameOrder);
  });
});
