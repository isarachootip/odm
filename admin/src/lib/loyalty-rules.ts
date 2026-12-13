import crypto from "node:crypto";

export const LOYALTY_REGISTER_BONUS = 100;
export const LOYALTY_POINTS_PER_ITEM = 10;
export const LOYALTY_REWARD_THRESHOLD = 200;
export const LOYALTY_REWARD_LABEL = "อาหารจานเดียวฟรี 1 จาน";

export type PointTransactionType =
  | "REGISTER_BONUS"
  | "ORDER_EARN"
  | "REDEEM"
  | "ADMIN_ADJUST";

export interface LoyaltySummary {
  points: number;
  rewardThreshold: number;
  remainingForReward: number;
  progressPercent: number;
  redeemableCount: number;
  canRedeem: boolean;
}

export type ValidationResult<T> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

export function sumOrderItemQuantity(
  items: ReadonlyArray<{ quantity: number }>
): number {
  return items.reduce((total, item) => {
    const qty = Number.isFinite(item.quantity) ? Math.max(0, Math.floor(item.quantity)) : 0;
    return total + qty;
  }, 0);
}

export function calculateOrderEarnedPoints(totalItems: number): number {
  if (!Number.isFinite(totalItems) || totalItems <= 0) {
    return 0;
  }
  return Math.floor(totalItems) * LOYALTY_POINTS_PER_ITEM;
}

export function calculateLoyaltySummary(rawPoints: number): LoyaltySummary {
  const points = Math.max(0, Math.floor(rawPoints));
  const remainingForReward = Math.max(0, LOYALTY_REWARD_THRESHOLD - points);
  const progressPercent = Math.min(
    100,
    Math.round((points / LOYALTY_REWARD_THRESHOLD) * 100)
  );
  const redeemableCount = Math.floor(points / LOYALTY_REWARD_THRESHOLD);

  return {
    points,
    rewardThreshold: LOYALTY_REWARD_THRESHOLD,
    remainingForReward,
    progressPercent,
    redeemableCount,
    canRedeem: redeemableCount >= 1,
  };
}

export function validateRedemption(
  currentPoints: number,
  cost: number = LOYALTY_REWARD_THRESHOLD
): ValidationResult<{ nextBalance: number; cost: number }> {
  if (!Number.isInteger(cost) || cost <= 0) {
    return { ok: false, error: "จำนวนแต้มที่แลกต้องมากกว่า 0" };
  }
  if (currentPoints < cost) {
    return {
      ok: false,
      error: `แต้มสะสมไม่พอ (มี ${currentPoints} แต้ม ต้องการ ${cost} แต้ม)`,
    };
  }
  return { ok: true, nextBalance: currentPoints - cost, cost };
}

export function validateAdminAdjustment(
  currentPoints: number,
  delta: number
): ValidationResult<{ nextBalance: number }> {
  if (!Number.isInteger(delta) || delta === 0) {
    return { ok: false, error: "จำนวนแต้มที่ปรับต้องเป็นจำนวนเต็มที่ไม่ใช่ 0" };
  }
  const nextBalance = currentPoints + delta;
  if (nextBalance < 0) {
    return {
      ok: false,
      error: `ไม่สามารถปรับแต้มต่ำกว่า 0 ได้ (คงเหลือ ${currentPoints} แต้ม)`,
    };
  }
  return { ok: true, nextBalance };
}

export function resolveLoyaltyTokenSecret(): string {
  return (
    process.env.LOYALTY_TOKEN_SECRET?.trim() ||
    process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim() ||
    process.env.NEXTAUTH_SECRET?.trim() ||
    "jhouse-loyalty-secret-2026"
  );
}

function signPayload(payloadB64: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");
}

export function createLoyaltyToken(
  lineUserId: string,
  secret: string = resolveLoyaltyTokenSecret(),
  expiresInSeconds: number = 60 * 60 * 24 * 7,
  nowMs: number = Date.now()
): string {
  const exp = Math.floor(nowMs / 1000) + expiresInSeconds;
  const payload = JSON.stringify({ uid: lineUserId, exp });
  const payloadB64 = Buffer.from(payload, "utf8").toString("base64url");
  const sig = signPayload(payloadB64, secret);
  return `${payloadB64}.${sig}`;
}

export function verifyLoyaltyToken(
  token: string,
  secret: string = resolveLoyaltyTokenSecret(),
  nowMs: number = Date.now()
): { valid: true; lineUserId: string } | { valid: false; reason: string } {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "INVALID_FORMAT" };
  }
  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) {
    return { valid: false, reason: "INVALID_FORMAT" };
  }

  const expectedSig = signPayload(payloadB64, secret);
  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: "INVALID_SIGNATURE" };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { uid?: unknown; exp?: unknown };

    if (typeof parsed.uid !== "string" || !parsed.uid.trim()) {
      return { valid: false, reason: "INVALID_PAYLOAD" };
    }
    if (typeof parsed.exp !== "number" || Math.floor(nowMs / 1000) > parsed.exp) {
      return { valid: false, reason: "EXPIRED" };
    }
    return { valid: true, lineUserId: parsed.uid };
  } catch {
    return { valid: false, reason: "INVALID_PAYLOAD" };
  }
}
