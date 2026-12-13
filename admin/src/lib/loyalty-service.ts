import { prisma } from "@/lib/prisma";
import { ensureFulfillmentSchema } from "@/lib/ensure-schema";
import {
  LOYALTY_REWARD_LABEL,
  LOYALTY_REWARD_THRESHOLD,
  calculateOrderEarnedPoints,
  sumOrderItemQuantity,
  validateAdminAdjustment,
  validateRedemption,
} from "@/lib/loyalty-rules";

export {
  getCustomerLoyaltyByLineUserId,
  getCustomerLoyaltyByPhone,
  type CustomerLoyaltyRecord,
  type LoyaltyTransactionRecord,
} from "@/lib/loyalty-queries";

export type PointMutationResult =
  | { success: true; balance: number; delta: number }
  | { success: false; error: string };

export async function awardOrderPointsIfEligible(params: {
  orderId: string;
  lineUserId: string | null | undefined;
  orderNumber?: string | null;
}): Promise<{ awarded: boolean; delta: number; balance: number }> {
  if (!params.lineUserId) {
    return { awarded: false, delta: 0, balance: 0 };
  }
  await ensureFulfillmentSchema();
  const lineUserId = params.lineUserId;

  return prisma.$transaction(async (tx) => {
    const profile = await tx.customerProfile.upsert({
      where: { lineUserId },
      update: {},
      create: { lineUserId, isConsent: false, points: 0 },
    });

    const existing = await tx.pointTransaction.findUnique({
      where: { orderId_type: { orderId: params.orderId, type: "ORDER_EARN" } },
      select: { id: true },
    });
    if (existing) {
      return { awarded: false, delta: 0, balance: profile.points };
    }

    const orderItems = await tx.orderItem.findMany({
      where: { orderId: params.orderId },
      select: { quantity: true },
    });
    const totalDishes = sumOrderItemQuantity(orderItems);
    const earnedPoints = calculateOrderEarnedPoints(totalDishes);
    if (earnedPoints <= 0) {
      return { awarded: false, delta: 0, balance: profile.points };
    }

    const updated = await tx.customerProfile.update({
      where: { id: profile.id },
      data: { points: { increment: earnedPoints } },
    });

    const orderCode = params.orderNumber || params.orderId.slice(-6).toUpperCase();
    const label = `สะสมแต้มจากออเดอร์ #${orderCode} (${totalDishes} จาน)`;

    await tx.pointTransaction.create({
      data: {
        customerProfileId: profile.id,
        lineUserId,
        orderId: params.orderId,
        type: "ORDER_EARN",
        delta: earnedPoints,
        balanceAfter: updated.points,
        note: label,
      },
    });

    return { awarded: true, delta: earnedPoints, balance: updated.points };
  });
}

export async function redeemCustomerReward(params: {
  customerProfileId: string;
  note?: string;
}): Promise<PointMutationResult> {
  await ensureFulfillmentSchema();

  return prisma.$transaction(async (tx) => {
    const profile = await tx.customerProfile.findUnique({
      where: { id: params.customerProfileId },
    });
    if (!profile) return { success: false, error: "ไม่พบข้อมูลลูกค้า" };

    const check = validateRedemption(profile.points, LOYALTY_REWARD_THRESHOLD);
    if (!check.ok) return { success: false, error: check.error };

    const updated = await tx.customerProfile.update({
      where: { id: profile.id },
      data: { points: check.nextBalance },
    });

    await tx.pointTransaction.create({
      data: {
        customerProfileId: profile.id,
        lineUserId: profile.lineUserId,
        type: "REDEEM",
        delta: -check.cost,
        balanceAfter: updated.points,
        note: params.note?.trim() || `แลกสิทธิ์ ${LOYALTY_REWARD_LABEL}`,
      },
    });

    return { success: true, balance: updated.points, delta: -check.cost };
  });
}

export async function adjustCustomerPoints(params: {
  customerProfileId: string;
  delta: number;
  note?: string;
}): Promise<PointMutationResult> {
  await ensureFulfillmentSchema();

  return prisma.$transaction(async (tx) => {
    const profile = await tx.customerProfile.findUnique({
      where: { id: params.customerProfileId },
    });
    if (!profile) return { success: false, error: "ไม่พบข้อมูลลูกค้า" };

    const check = validateAdminAdjustment(profile.points, params.delta);
    if (!check.ok) return { success: false, error: check.error };

    const updated = await tx.customerProfile.update({
      where: { id: profile.id },
      data: { points: check.nextBalance },
    });

    await tx.pointTransaction.create({
      data: {
        customerProfileId: profile.id,
        lineUserId: profile.lineUserId,
        type: "ADMIN_ADJUST",
        delta: params.delta,
        balanceAfter: updated.points,
        note:
          params.note?.trim() ||
          (params.delta > 0 ? "แอดมินเพิ่มแต้มสะสม" : "แอดมินปรับลดแต้มสะสม"),
      },
    });

    return { success: true, balance: updated.points, delta: params.delta };
  });
}
