import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  filterPublicBranchPromotions,
  getCampaignStatus,
  matchesPromotionCommand,
  resolveCampaignProductPricing,
} from "./campaign-pricing.ts";

describe("chatbot campaign-pricing", () => {
  const now = new Date("2026-12-13T14:00:00.000Z");

  const porkProduct = {
    id: "prod-pork",
    price: 50,
    promotionPrice: 30,
    promotionStart: new Date("2026-12-14T00:00:00.000Z"),
    promotionEnd: new Date("2026-12-15T23:59:59.000Z"),
  };

  it("matches Thai and English LINE promotion trigger keywords accurately", () => {
    assert.equal(matchesPromotionCommand("โปรโมชัน"), true);
    assert.equal(matchesPromotionCommand("โปรโมชั่น"), true);
    assert.equal(matchesPromotionCommand("โปร"), true);
    assert.equal(matchesPromotionCommand("ดูโปรโมชัน"), true);
    assert.equal(matchesPromotionCommand("Promotion"), true);
    assert.equal(matchesPromotionCommand("promo"), true);
    assert.equal(matchesPromotionCommand("ส่วนลด"), true);
    assert.equal(matchesPromotionCommand("มีโปรไหม"), true);
    assert.equal(matchesPromotionCommand("มีโปรโมชั่นมั้ย"), true);
    assert.equal(matchesPromotionCommand("สินค้าโปรโมชัน"), true);
    assert.equal(matchesPromotionCommand("เมนูโปรโมชั่น"), true);
    assert.equal(matchesPromotionCommand("ดูสินค้าโปร"), true);
    assert.equal(matchesPromotionCommand("ดูเมนู โปรโมชัน"), true);
    assert.equal(matchesPromotionCommand("สินค้าลดราคา"), true);

    assert.equal(matchesPromotionCommand("ข้าวหมูย่างจิ้มแจ่ว"), false);
    assert.equal(matchesPromotionCommand("โปรแกรมเมอร์"), false);
    assert.equal(matchesPromotionCommand("โปรตีน"), false);
    assert.equal(matchesPromotionCommand("เมนู"), false);
  });

  it("filters ACTIVE and SCHEDULED promotions for global or matching branch", () => {
    const promos = [
      { id: "sched-global", isActive: true, branchId: null, startDate: new Date("2026-12-14T00:00:00.000Z"), endDate: null, sortOrder: 0 },
      { id: "active-hq", isActive: true, branchId: "b-hq", startDate: new Date("2026-12-10T00:00:00.000Z"), endDate: null, sortOrder: 2 },
      { id: "active-other", isActive: true, branchId: "b-other", startDate: new Date("2026-12-10T00:00:00.000Z"), endDate: null, sortOrder: 0 },
      { id: "expired", isActive: true, branchId: null, startDate: null, endDate: new Date("2026-12-12T00:00:00.000Z"), sortOrder: 0 },
      { id: "inactive", isActive: false, branchId: null, startDate: null, endDate: null, sortOrder: 0 },
    ];

    const visible = filterPublicBranchPromotions(promos, "b-hq", now);
    assert.deepEqual(
      visible.map((p) => p.id),
      ["active-hq", "sched-global"]
    );
  });

  it("applies campaign promoPrice for SCHEDULED (pre-order) and ACTIVE campaigns", () => {
    const scheduled = {
      id: "promo-1415",
      title: "14-15 ธันวา",
      isActive: true,
      startDate: new Date("2026-12-14T00:00:00.000Z"),
      endDate: new Date("2026-12-15T23:59:59.000Z"),
      items: [{ productId: "prod-pork", promoPrice: 30 }],
    };

    assert.equal(getCampaignStatus(scheduled, now), "SCHEDULED");
    const res = resolveCampaignProductPricing(porkProduct, scheduled, now);
    assert.equal(res.regularPrice, 50);
    assert.equal(res.effectivePrice, 30);
    assert.equal(res.isOnPromotion, true);
    assert.equal(res.appliedPromotion?.id, "promo-1415");
    assert.equal(res.appliedPromotion?.status, "SCHEDULED");
  });

  it("rejects EXPIRED or INACTIVE campaigns and falls back to product date-aware pricing", () => {
    const expired = {
      id: "promo-old",
      title: "โปรหมดอายุ",
      isActive: true,
      startDate: new Date("2026-12-01T00:00:00.000Z"),
      endDate: new Date("2026-12-10T00:00:00.000Z"),
      items: [{ productId: "prod-pork", promoPrice: 25 }],
    };

    const res = resolveCampaignProductPricing(porkProduct, expired, now);
    assert.equal(res.effectivePrice, 50);
    assert.equal(res.isOnPromotion, false);
    assert.equal(res.appliedPromotion, null);

    const archived = {
      id: "promo-archived",
      title: "โปรเก็บเข้าประวัติแล้ว",
      isActive: true,
      archivedAt: new Date("2026-12-13T10:00:00.000Z"),
      startDate: null,
      endDate: null,
      items: [{ productId: "prod-pork", promoPrice: 20 }],
    };
    const resArchived = resolveCampaignProductPricing(porkProduct, archived, now);
    assert.equal(resArchived.effectivePrice, 50);
    assert.equal(resArchived.appliedPromotion, null);
  });
});
