import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parsePromotionPriceFields,
  resolveProductPricing,
} from "./product-pricing.ts";

describe("admin product-pricing", () => {
  const now = new Date("2026-12-15T10:00:00.000Z");

  it("applies promotionPrice when within promotionStart and promotionEnd", () => {
    const res = resolveProductPricing(
      {
        price: 65,
        promotionPrice: 30,
        promotionStart: new Date("2026-12-14T00:00:00.000Z"),
        promotionEnd: new Date("2026-12-16T23:59:59.000Z"),
      },
      now
    );

    assert.equal(res.regularPrice, 65);
    assert.equal(res.effectivePrice, 30);
    assert.equal(res.salePrice, 30);
    assert.equal(res.isOnPromotion, true);
  });

  it("reverts to regular price before start or after end date", () => {
    const upcoming = resolveProductPricing(
      {
        price: 65,
        promotionPrice: 30,
        promotionStart: new Date("2026-12-16T00:00:00.000Z"),
        promotionEnd: new Date("2026-12-20T23:59:59.000Z"),
      },
      now
    );
    assert.equal(upcoming.effectivePrice, 65);
    assert.equal(upcoming.salePrice, undefined);
    assert.equal(upcoming.isOnPromotion, false);

    const expired = resolveProductPricing(
      {
        price: 65,
        promotionPrice: 30,
        promotionStart: new Date("2026-12-10T00:00:00.000Z"),
        promotionEnd: new Date("2026-12-14T23:59:59.000Z"),
      },
      now
    );
    assert.equal(expired.effectivePrice, 65);
    assert.equal(expired.salePrice, undefined);
    assert.equal(expired.isOnPromotion, false);
  });

  it("ignores promotionPrice when null, negative, or >= regularPrice", () => {
    assert.equal(
      resolveProductPricing({ price: 50, promotionPrice: 60 }, now).isOnPromotion,
      false
    );
    assert.equal(
      resolveProductPricing({ price: 50, promotionPrice: 50 }, now).isOnPromotion,
      false
    );
    assert.equal(
      resolveProductPricing({ price: 50, promotionPrice: null }, now).isOnPromotion,
      false
    );
  });

  it("parses and validates form promotion price fields", () => {
    const valid = parsePromotionPriceFields({
      promotionPrice: "30",
      promotionStart: "2026-12-14",
      promotionEnd: "2026-12-16",
    });
    assert.equal(valid.ok, true);
    if (valid.ok) {
      assert.equal(valid.data.promotionPrice, 30);
      assert.equal(valid.data.promotionStart?.toISOString(), "2026-12-14T00:00:00.000Z");
      assert.equal(valid.data.promotionEnd?.toISOString(), "2026-12-16T23:59:59.000Z");
    }

    const cleared = parsePromotionPriceFields({
      promotionPrice: "",
      promotionStart: "",
      promotionEnd: "",
    });
    assert.equal(cleared.ok, true);
    if (cleared.ok) {
      assert.equal(cleared.data.promotionPrice, null);
      assert.equal(cleared.data.promotionStart, null);
      assert.equal(cleared.data.promotionEnd, null);
    }

    const invalidRange = parsePromotionPriceFields({
      promotionPrice: "30",
      promotionStart: "2026-12-20",
      promotionEnd: "2026-12-14",
    });
    assert.equal(invalidRange.ok, false);
  });
});
