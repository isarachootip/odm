import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  LOYALTY_ORDER_POINTS,
  LOYALTY_REGISTER_BONUS,
  LOYALTY_REWARD_THRESHOLD,
  calculateLoyaltySummary,
  calculateOrderEarnedPoints,
  createLoyaltyToken,
  validateAdminAdjustment,
  validateRedemption,
  verifyLoyaltyToken,
} from "./loyalty-rules.ts";

describe("admin loyalty rules", () => {
  it("matches J-House point constants and summary math", () => {
    assert.equal(LOYALTY_REGISTER_BONUS, 100);
    assert.equal(LOYALTY_ORDER_POINTS, 10);
    assert.equal(LOYALTY_REWARD_THRESHOLD, 200);
    assert.equal(calculateOrderEarnedPoints(), 10);
    assert.equal(calculateLoyaltySummary(100).progressPercent, 50);
    assert.equal(calculateLoyaltySummary(200).canRedeem, true);
  });

  it("validates redemption and admin adjustments", () => {
    assert.equal(validateRedemption(199).ok, false);
    assert.deepEqual(validateRedemption(200), { ok: true, nextBalance: 0, cost: 200 });
    assert.equal(validateAdminAdjustment(10, -20).ok, false);
    assert.deepEqual(validateAdminAdjustment(10, 25), { ok: true, nextBalance: 35 });
  });

  it("verifies signed tokens created for LINE users", () => {
    const secret = "shared-secret";
    const now = 1_700_000_000_000;
    const token = createLoyaltyToken("Uabcdef123456", secret, 600, now);
    assert.deepEqual(verifyLoyaltyToken(token, secret, now + 5000), {
      valid: true,
      lineUserId: "Uabcdef123456",
    });
    assert.equal(verifyLoyaltyToken(token, secret, now + 601_000).valid, false);
  });
});
