import { prisma } from "./db";
import { ensureFulfillmentSchema } from "./ensure-schema";
import {
  LOYALTY_REGISTER_BONUS,
  calculateLoyaltySummary,
  calculateOrderEarnedPoints,
  sumOrderItemQuantity,
  type LoyaltySummary,
} from "./loyalty-rules";

export interface FollowedCustomerInput {
  lineUserId: string;
  lineDisplayName?: string | null;
  linePictureUrl?: string | null;
}

export interface PointAwardResult {
  awarded: boolean;
  delta: number;
  balance: number;
}

export interface CustomerLoyaltyView {
  id: string;
  lineUserId: string;
  displayName: string;
  pictureUrl: string | null;
  phone: string | null;
  isConsent: boolean;
  summary: LoyaltySummary;
  transactions: Array<{
    id: string;
    type: string;
    delta: number;
    balanceAfter: number;
    note: string | null;
    orderId: string | null;
    createdAt: Date;
  }>;
}

export async function upsertFollowedCustomer(
  input: FollowedCustomerInput
): Promise<void> {
  await ensureFulfillmentSchema();
  const displayName = input.lineDisplayName?.trim() || null;
  const pictureUrl = input.linePictureUrl?.trim() || null;

  await prisma.customerProfile.upsert({
    where: { lineUserId: input.lineUserId },
    update: {
      ...(displayName ? { lineDisplayName: displayName } : {}),
      ...(pictureUrl ? { linePictureUrl: pictureUrl } : {}),
    },
    create: {
      lineUserId: input.lineUserId,
      lineDisplayName: displayName,
      linePictureUrl: pictureUrl,
      nickname: displayName,
      isConsent: false,
      points: 0,
    },
  });
}

export async function awardRegistrationBonus(
  lineUserId: string
): Promise<PointAwardResult> {
  await ensureFulfillmentSchema();

  return prisma.$transaction(async (tx) => {
    const profile = await tx.customerProfile.upsert({
      where: { lineUserId },
      update: {},
      create: { lineUserId, isConsent: true, points: 0 },
    });

    const existing = await tx.pointTransaction.findFirst({
      where: { customerProfileId: profile.id, type: "REGISTER_BONUS" },
      select: { id: true },
    });
    if (existing) {
      return { awarded: false, delta: 0, balance: profile.points };
    }

    const updated = await tx.customerProfile.update({
      where: { id: profile.id },
      data: { points: { increment: LOYALTY_REGISTER_BONUS } },
    });

    await tx.pointTransaction.create({
      data: {
        customerProfileId: profile.id,
        lineUserId,
        type: "REGISTER_BONUS",
        delta: LOYALTY_REGISTER_BONUS,
        balanceAfter: updated.points,
        note: "โบนัสสมัครสมาชิกครั้งแรก",
      },
    });

    return { awarded: true, delta: LOYALTY_REGISTER_BONUS, balance: updated.points };
  });
}

export async function awardOrderPoints(params: {
  orderId: string;
  lineUserId: string;
  orderNumber?: string | null;
}): Promise<PointAwardResult> {
  await ensureFulfillmentSchema();

  return prisma.$transaction(async (tx) => {
    const profile = await tx.customerProfile.upsert({
      where: { lineUserId: params.lineUserId },
      update: {},
      create: { lineUserId: params.lineUserId, isConsent: false, points: 0 },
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
        lineUserId: params.lineUserId,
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

export async function getLoyaltyProfileByLineUserId(
  lineUserId: string
): Promise<CustomerLoyaltyView> {
  await ensureFulfillmentSchema();

  const profile = await prisma.customerProfile.upsert({
    where: { lineUserId },
    update: {},
    create: { lineUserId, isConsent: false, points: 0 },
    include: { PointTransactions: { orderBy: { createdAt: "desc" }, take: 10 } },
  });

  return {
    id: profile.id,
    lineUserId: profile.lineUserId,
    displayName:
      profile.nickname || profile.lineDisplayName || "ลูกค้าสมาชิก J-House",
    pictureUrl: profile.linePictureUrl,
    phone: profile.phone,
    isConsent: profile.isConsent,
    summary: calculateLoyaltySummary(profile.points),
    transactions: profile.PointTransactions,
  };
}
