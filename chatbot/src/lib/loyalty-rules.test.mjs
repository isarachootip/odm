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

describe("loyalty rules", () => {
  it("uses expected J-House constants", () => {
    assert.equal(LOYALTY_REGISTER_BONUS, 100);
    assert.equal(LOYALTY_ORDER_POINTS, 10);
    assert.equal(LOYALTY_REWARD_THRESHOLD, 200);
    assert.equal(calculateOrderEarnedPoints(), 10);
  });

  it("computes loyalty progress summary accurately", () => {
    assert.deepEqual(calculateLoyaltySummary(0), {
      points: 0,
      rewardThreshold: 200,
      remainingForReward: 200,
      progressPercent: 0,
      redeemableCount: 0,
      canRedeem: false,
    });

    assert.deepEqual(calculateLoyaltySummary(130), {
      points: 130,
      rewardThreshold: 200,
      remainingForReward: 70,
      progressPercent: 65,
      redeemableCount: 0,
      canRedeem: false,
    });

    assert.deepEqual(calculateLoyaltySummary(450), {
      points: 450,
      rewardThreshold: 200,
      remainingForReward: 0,
      progressPercent: 100,
      redeemableCount: 2,
      canRedeem: true,
    });
  });

  it("validates redemption against minimum threshold and balance", () => {
    const fail = validateRedemption(150);
    assert.equal(fail.ok, false);

    const ok = validateRedemption(230);
    assert.deepEqual(ok, { ok: true, nextBalance: 30, cost: 200 });
  });

  it("validates admin point adjustments and blocks negative balance", () => {
    assert.equal(validateAdminAdjustment(50, 0).ok, false);
    assert.equal(validateAdminAdjustment(50, -60).ok, false);
    assert.deepEqual(validateAdminAdjustment(50, -20), { ok: true, nextBalance: 30 });
    assert.deepEqual(validateAdminAdjustment(50, 40), { ok: true, nextBalance: 90 });
  });

  it("creates and verifies signed loyalty tokens with expiration and tamper checks", () => {
    const secret = "test-secret-key";
    const now = 1_700_000_000_000;
    const token = createLoyaltyToken("U1234567890abcdef", secret, 3600, now);

    const verified = verifyLoyaltyToken(token, secret, now + 1000);
    assert.deepEqual(verified, { valid: true, lineUserId: "U1234567890abcdef" });

    const expired = verifyLoyaltyToken(token, secret, now + 3_700_000);
    assert.equal(expired.valid, false);

    const wrongSecret = verifyLoyaltyToken(token, "other-secret", now + 1000);
    assert.equal(wrongSecret.valid, false);

    const tampered = verifyLoyaltyToken(token + "x", secret, now + 1000);
    assert.equal(tampered.valid, false);
  });
});
