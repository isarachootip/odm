import { prisma } from "@/lib/prisma";

function getStartOfToday(): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

export async function getNextBranchQueueInfo(branchId: string | null): Promise<{
  queueNumber: number;
  ordersAhead: number;
  estWaitMinutes: number;
}> {
  const today = getStartOfToday();

  const [todayPaidCount, ordersAhead] = await Promise.all([
    prisma.order.count({
      where: {
        branchId: branchId ?? undefined,
        status: { in: ["PAID", "PROCESSING", "SHIPPED", "COMPLETED"] },
        updatedAt: { gte: today },
      },
    }),
    prisma.order.count({
      where: {
        branchId: branchId ?? undefined,
        status: { in: ["PAID", "PROCESSING"] },
        updatedAt: { gte: today },
      },
    }),
  ]);

  const queueNumber = todayPaidCount + 1;
  const estWaitMinutes = (ordersAhead + 1) * 5;

  return { queueNumber, ordersAhead, estWaitMinutes };
}

export async function resolveOrderLineUserId(
  existingLineUserId: string | null,
  customerPhone: string | null
): Promise<string | null> {
  if (existingLineUserId) return existingLineUserId;
  if (!customerPhone) return null;

  try {
    const profile = await prisma.customerProfile.findFirst({
      where: { phone: customerPhone },
      select: { lineUserId: true },
    });
    return profile?.lineUserId || null;
  } catch (err: unknown) {
    console.warn("Could not lookup CustomerProfile by phone:", err);
    return null;
  }
}
