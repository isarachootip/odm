"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ensureSlipSchema } from "@/lib/ensure-schema";
import { revalidatePath } from "next/cache";
import { OrderStatus } from "@prisma/client";
import { awardOrderPointsIfEligible } from "@/lib/loyalty-service";
import { getNextBranchQueueInfo, resolveOrderLineUserId } from "@/lib/order-queue-service";
import { sendSlipApprovedLineNotice } from "@/lib/line-order-notifier";
import { sendOrderFulfillmentLineNotice } from "@/lib/line-status-notifier";

export async function updateOrderStatus(orderId: string, newStatus: OrderStatus) {
  try {
    await ensureSlipSchema();
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      throw new Error("Unauthorized");
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        queueNumber: true,
        orderNumber: true,
        total: true,
        branchId: true,
        customerPhone: true,
        lineUserId: true,
        status: true,
        deliveryType: true,
        deliveryLocation: true,
        paymentSlipUrl: true,
        transactionRef: true,
        slipVerificationStatus: true,
        slipVerificationData: true,
        branch: { select: { lineChannelAccessToken: true } },
      },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    const resolvedLineUserId = await resolveOrderLineUserId(order.lineUserId, order.customerPhone);
    let assignedQueueNumber = order.queueNumber;
    let queueAhead = 0;
    let estWaitMinutes = 5;

    if (newStatus === "PAID" && !assignedQueueNumber) {
      const queueInfo = await getNextBranchQueueInfo(order.branchId);
      assignedQueueNumber = queueInfo.queueNumber;
      queueAhead = queueInfo.ordersAhead;
      estWaitMinutes = queueInfo.estWaitMinutes;
    }

    let candidateTransRef: string | undefined;
    if (newStatus === "PAID" && !order.transactionRef && order.slipVerificationData && typeof order.slipVerificationData === "object") {
      const extractedRef = (order.slipVerificationData as { extracted?: { transRef?: string | null } }).extracted?.transRef;
      if (extractedRef) {
        const existingRef = await prisma.order.findUnique({
          where: { transactionRef: extractedRef },
          select: { id: true },
        });
        if (!existingRef || existingRef.id === orderId) {
          candidateTransRef = extractedRef;
        }
      }
    }

    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
        ...(newStatus === "PAID" && !order.queueNumber
          ? { queueNumber: assignedQueueNumber, paymentVerifiedAt: new Date() }
          : {}),
        ...(newStatus === "PAID" && order.slipVerificationStatus !== "APPROVED"
          ? { slipVerificationStatus: "MANUAL_APPROVED" }
          : {}),
        ...(candidateTransRef ? { transactionRef: candidateTransRef } : {}),
        ...(resolvedLineUserId && !order.lineUserId ? { lineUserId: resolvedLineUserId } : {}),
      },
    });

    let pointsAwarded: { delta: number; balance: number } | null = null;
    if ((newStatus === "PAID" || newStatus === "COMPLETED") && resolvedLineUserId) {
      try {
        const award = await awardOrderPointsIfEligible({
          orderId,
          lineUserId: resolvedLineUserId,
          orderNumber: order.orderNumber,
        });
        if (award.awarded) pointsAwarded = { delta: award.delta, balance: award.balance };
      } catch (loyaltyErr: unknown) {
        console.error("Failed to award loyalty points on status update:", loyaltyErr);
      }
    }

    if (newStatus === "PAID" && order.status === "PENDING" && resolvedLineUserId && assignedQueueNumber) {
      await sendSlipApprovedLineNotice({
        lineUserId: resolvedLineUserId,
        branchId: order.branchId,
        orderNumber: order.orderNumber || orderId.slice(-6).toUpperCase(),
        queueNumber: assignedQueueNumber,
        orderTotal: Number(order.total),
        ordersAhead: queueAhead,
        estWaitMinutes,
        pointsAwarded,
      });
    }

    if ((newStatus === "SHIPPED" || newStatus === "COMPLETED") && resolvedLineUserId) {
      const accessToken =
        order.branch?.lineChannelAccessToken || process.env.LINE_CHANNEL_ACCESS_TOKEN;
      if (accessToken) {
        await sendOrderFulfillmentLineNotice({
          accessToken,
          lineUserId: resolvedLineUserId,
          orderId,
          queueNumber: assignedQueueNumber,
          status: newStatus,
          deliveryType: order.deliveryType,
          deliveryLocation: order.deliveryLocation,
        });
      } else {
        console.warn("LINE_CHANNEL_ACCESS_TOKEN is missing in .env");
      }
    }

    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath(`/checkout/success/${orderId}`);

    return { success: true };
  } catch (error: unknown) {
    console.error("Update Order Status Error:", error);
    throw new Error("Failed to update order status");
  }
}
