import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  LOYALTY_POINTS_PER_ITEM,
  LOYALTY_REGISTER_BONUS,
  LOYALTY_REWARD_THRESHOLD,
  calculateLoyaltySummary,
  calculateOrderEarnedPoints,
  createLoyaltyToken,
  sumOrderItemQuantity,
  validateAdminAdjustment,
  validateRedemption,
  verifyLoyaltyToken,
} from "./loyalty-rules.ts";

describe("loyalty rules", () => {
  it("calculates 10 points per dish accurately", () => {
    assert.equal(LOYALTY_REGISTER_BONUS, 100);
    assert.equal(LOYALTY_POINTS_PER_ITEM, 10);
    assert.equal(LOYALTY_REWARD_THRESHOLD, 200);
    assert.equal(calculateOrderEarnedPoints(0), 0);
    assert.equal(calculateOrderEarnedPoints(-2), 0);
    assert.equal(calculateOrderEarnedPoints(1), 10);
    assert.equal(calculateOrderEarnedPoints(3), 30);
    assert.equal(sumOrderItemQuantity([{ quantity: 2 }, { quantity: 3 }]), 5);
    assert.equal(
      calculateOrderEarnedPoints(
        sumOrderItemQuantity([{ quantity: 2 }, { quantity: 1 }])
      ),
      30
    );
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
    assert.equal(validateRedemption(150).ok, false);
    assert.deepEqual(validateRedemption(230), {
      ok: true,
      nextBalance: 30,
      cost: 200,
    });
  });

  it("validates admin point adjustments and blocks negative balance", () => {
    assert.equal(validateAdminAdjustment(50, 0).ok, false);
    assert.equal(validateAdminAdjustment(50, -60).ok, false);
    assert.deepEqual(validateAdminAdjustment(50, -20), {
      ok: true,
      nextBalance: 30,
    });
    assert.deepEqual(validateAdminAdjustment(50, 40), {
      ok: true,
      nextBalance: 90,
    });
  });

  it("creates and verifies signed loyalty tokens with expiration and tamper checks", () => {
    const secret = "test-secret-key";
    const now = 1_700_000_000_000;
    const token = createLoyaltyToken("U1234567890abcdef", secret, 3600, now);

    assert.deepEqual(verifyLoyaltyToken(token, secret, now + 1000), {
      valid: true,
      lineUserId: "U1234567890abcdef",
    });
    assert.equal(verifyLoyaltyToken(token, secret, now + 3_700_000).valid, false);
    assert.equal(verifyLoyaltyToken(token, "other-secret", now + 1000).valid, false);
    assert.equal(verifyLoyaltyToken(token + "x", secret, now + 1000).valid, false);
  });
});
