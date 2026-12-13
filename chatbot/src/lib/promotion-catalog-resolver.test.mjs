import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildUnifiedPromotionCatalog,
  resolveProductBranchPromotionPricing,
} from "./promotion-catalog-resolver.ts";

describe("chatbot promotion-catalog-resolver", () => {
  const now = new Date("2026-12-15T10:00:00.000Z");

  const globalCampaign = {
    id: "promo-global",
    title: "โปรทุกสาขา",
    isActive: true,
    archivedAt: null,
    branchId: null,
    sortOrder: 0,
    startDate: new Date("2026-12-10T00:00:00.000Z"),
    endDate: new Date("2026-12-20T23:59:59.000Z"),
    imageUrl: "https://jhousec.online/promo-global.jpg",
    items: [
      {
        productId: "prod-1",
        promoPrice: 45,
        product: {
          id: "prod-1",
          name: "ข้าวกะเพราหมูกรอบ",
          price: 65,
          promotionPrice: 50,
          promotionStart: null,
          promotionEnd: null,
          images: ["https://jhousec.online/p1.jpg"],
          specifications: null,
          isActive: true,
        },
      },
    ],
  };

  const branchCampaign = {
    id: "promo-hq",
    title: "โปรพิเศษสาขา HQ",
    isActive: true,
    archivedAt: null,
    branchId: "branch-hq",
    sortOrder: 5,
    startDate: new Date("2026-12-14T00:00:00.000Z"),
    endDate: new Date("2026-12-16T23:59:59.000Z"),
    imageUrl: "https://jhousec.online/promo-hq.jpg",
    items: [
      {
        productId: "prod-1",
        promoPrice: 39,
        product: {
          id: "prod-1",
          name: "ข้าวกะเพราหมูกรอบ",
          price: 65,
          promotionPrice: 50,
          promotionStart: null,
          promotionEnd: null,
          images: ["https://jhousec.online/p1.jpg"],
          specifications: null,
          isActive: true,
        },
      },
    ],
  };

  const scheduledCampaign = {
    id: "promo-future",
    title: "โปรพรุ่งนี้",
    isActive: true,
    archivedAt: null,
    branchId: "branch-hq",
    sortOrder: 0,
    startDate: new Date("2026-12-16T00:00:00.000Z"),
    endDate: new Date("2026-12-18T23:59:59.000Z"),
    imageUrl: "https://jhousec.online/promo-future.jpg",
    items: [
      {
        productId: "prod-3",
        promoPrice: 29,
        product: {
          id: "prod-3",
          name: "ข้าวไข่เจียว",
          price: 50,
          promotionPrice: null,
          promotionStart: null,
          promotionEnd: null,
          images: ["https://jhousec.online/p3.jpg"],
          specifications: null,
          isActive: true,
        },
      },
    ],
  };

  it("prioritizes branch-specific ACTIVE campaign over global campaign and product price", () => {
    const product = {
      id: "prod-1",
      price: 65,
      promotionPrice: 50,
      promotionStart: null,
      promotionEnd: null,
    };

    const res = resolveProductBranchPromotionPricing({
      product,
      activeCampaigns: [globalCampaign, branchCampaign],
      branchId: "branch-hq",
      now,
    });

    assert.equal(res.effectivePrice, 39);
    assert.equal(res.regularPrice, 65);
    assert.equal(res.isOnPromotion, true);
    assert.equal(res.appliedPromotion?.id, "promo-hq");
    assert.equal(res.promotionBadge, "🔥 โปรโมชัน • โปรพิเศษสาขา HQ");
  });

  it("does not apply SCHEDULED campaign automatically on regular menu, unless explicitly selected", () => {
    const product = {
      id: "prod-3",
      price: 50,
      promotionPrice: null,
      promotionStart: null,
      promotionEnd: null,
    };

    const autoRes = resolveProductBranchPromotionPricing({
      product,
      activeCampaigns: [scheduledCampaign],
      branchId: "branch-hq",
      now,
    });
    assert.equal(autoRes.effectivePrice, 50);
    assert.equal(autoRes.isOnPromotion, false);
    assert.equal(autoRes.promotionBadge, undefined);

    const explicitRes = resolveProductBranchPromotionPricing({
      product,
      activeCampaigns: [scheduledCampaign],
      explicitCampaign: scheduledCampaign,
      branchId: "branch-hq",
      now,
    });
    assert.equal(explicitRes.effectivePrice, 29);
    assert.equal(explicitRes.isOnPromotion, true);
    assert.equal(explicitRes.appliedPromotion?.status, "SCHEDULED");
    assert.equal(explicitRes.promotionBadge, "🕒 สั่งล่วงหน้าราคาโปร • โปรพรุ่งนี้");
  });

  it("falls back to standalone Product.promotionPrice with generic badge", () => {
    const product = {
      id: "prod-standalone",
      price: 80,
      promotionPrice: 59,
      promotionStart: new Date("2026-12-14T00:00:00.000Z"),
      promotionEnd: new Date("2026-12-16T23:59:59.000Z"),
    };

    const res = resolveProductBranchPromotionPricing({
      product,
      activeCampaigns: [globalCampaign],
      branchId: "branch-hq",
      now,
    });

    assert.equal(res.effectivePrice, 59);
    assert.equal(res.regularPrice, 80);
    assert.equal(res.isOnPromotion, true);
    assert.equal(res.appliedPromotion, null);
    assert.equal(res.promotionBadge, "🔥 สินค้าลดราคาพิเศษ");
  });

  it("builds unified catalog combining campaigns and deduplicated standalone discounted products", () => {
    const standaloneCandidates = [
      {
        id: "prod-1",
        name: "ข้าวกะเพราหมูกรอบ",
        price: 65,
        promotionPrice: 50,
        promotionStart: null,
        promotionEnd: null,
        images: ["https://jhousec.online/p1.jpg"],
        specifications: null,
        isActive: true,
      },
      {
        id: "prod-2",
        name: "ชาไทยเย็น",
        price: 60,
        promotionPrice: 40,
        promotionStart: new Date("2026-12-10T00:00:00.000Z"),
        promotionEnd: new Date("2026-12-20T23:59:59.000Z"),
        images: ["https://jhousec.online/p2.jpg"],
        specifications: null,
        isActive: true,
      },
      {
        id: "prod-expired",
        name: "ชาเขียวหมดโปร",
        price: 60,
        promotionPrice: 35,
        promotionStart: new Date("2026-12-01T00:00:00.000Z"),
        promotionEnd: new Date("2026-12-10T23:59:59.000Z"),
        images: ["https://jhousec.online/p-exp.jpg"],
        specifications: null,
        isActive: true,
      },
    ];

    const catalog = buildUnifiedPromotionCatalog({
      campaigns: [globalCampaign, branchCampaign],
      standaloneProducts: standaloneCandidates,
      now,
    });

    assert.equal(catalog.campaigns.length, 2);
    assert.deepEqual(
      catalog.standaloneProducts.map((entry) => entry.product.id),
      ["prod-2"]
    );
    assert.equal(catalog.standaloneProducts[0].pricing.effectivePrice, 40);
    assert.equal(catalog.totalProductCount, 2);
    assert.equal(catalog.hasPromotions, true);
    assert.equal(catalog.featuredImageUrl, "https://jhousec.online/promo-global.jpg");
  });

  it("supports standalone-only promotions when no campaign exists", () => {
    const catalog = buildUnifiedPromotionCatalog({
      campaigns: [],
      standaloneProducts: [
        {
          id: "prod-2",
          name: "ชาไทยเย็น",
          price: 60,
          promotionPrice: 40,
          promotionStart: null,
          promotionEnd: null,
          images: ["https://jhousec.online/p2.jpg"],
          specifications: null,
          isActive: true,
        },
      ],
      now,
    });

    assert.equal(catalog.campaigns.length, 0);
    assert.equal(catalog.standaloneProducts.length, 1);
    assert.equal(catalog.totalProductCount, 1);
    assert.equal(catalog.hasPromotions, true);
    assert.equal(catalog.featuredImageUrl, "https://jhousec.online/p2.jpg");
  });
});
