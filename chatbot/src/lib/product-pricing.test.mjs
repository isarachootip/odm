import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveProductPricing } from "./product-pricing.ts";

describe("chatbot product-pricing", () => {
  const now = new Date("2026-12-15T10:00:00.000Z");

  it("returns 30 baht effectivePrice during active promo window", () => {
    const res = resolveProductPricing(
      {
        price: 60,
        promotionPrice: 30,
        promotionStart: "2026-12-14T00:00:00.000Z",
        promotionEnd: "2026-12-16T23:59:59.000Z",
      },
      now
    );

    assert.equal(res.effectivePrice, 30);
    assert.equal(res.regularPrice, 60);
    assert.equal(res.isOnPromotion, true);
  });

  it("returns regularPrice once promotion has expired", () => {
    const res = resolveProductPricing(
      {
        price: 60,
        promotionPrice: 30,
        promotionStart: "2026-12-10T00:00:00.000Z",
        promotionEnd: "2026-12-14T23:59:59.000Z",
      },
      now
    );

    assert.equal(res.effectivePrice, 60);
    assert.equal(res.isOnPromotion, false);
  });
});
