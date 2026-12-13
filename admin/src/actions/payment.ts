"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { saveUploadedSlip } from "@/lib/slip-storage";
import { readPaymentSlip } from "@/lib/slip-reader";
import {
  evaluateSlipReading,
  type SlipVerificationSummaryData,
} from "@/lib/slip-verification-rules";
import {
  getNextBranchQueueInfo,
  resolveOrderLineUserId,
} from "@/lib/order-queue-service";
import { awardOrderPointsIfEligible } from "@/lib/loyalty-service";
import {
  sendSlipApprovedLineNotice,
  sendSlipManualReviewLineNotice,
} from "@/lib/line-order-notifier";

export type UploadSlipActionResult =
  | { ok: true; summary: SlipVerificationSummaryData }
  | { ok: false; error: string };

export async function uploadSlip(
  orderId: string,
  formData: FormData
): Promise<UploadSlipActionResult> {
  try {
    const rawFile = formData.get("slip");
    if (!(rawFile instanceof File)) {
      return { ok: false, error: "ไม่พบไฟล์ภาพสลิป กรุณาเลือกไฟล์ใหม่อีกครั้ง" };
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true, status: true, total: true, branchId: true,
        orderNumber: true, queueNumber: true, customerPhone: true,
        lineUserId: true, isPreorder: true,
      },
    });
    if (!order) return { ok: false, error: "ไม่พบคำสั่งซื้อนี้ในระบบ" };
    if (["PAID", "PROCESSING", "SHIPPED", "COMPLETED"].includes(order.status)) {
      return { ok: false, error: "คำสั่งซื้อนี้ได้รับการยืนยันการชำระเงินแล้ว" };
    }

    const saved = await saveUploadedSlip(orderId, rawFile);
    if (!saved.ok) return { ok: false, error: saved.error };

    const paymentConfig = await prisma.paymentConfig.findFirst({
      where: { isDefault: true },
      orderBy: { createdAt: "desc" },
    });

    const extracted = await readPaymentSlip(saved.data.originalBuffer, paymentConfig);
    let isDuplicateRef = false;
    if (extracted.transRef) {
      const existingByRef = await prisma.order.findUnique({
        where: { transactionRef: extracted.transRef },
        select: { id: true },
      });
      isDuplicateRef = Boolean(existingByRef && existingByRef.id !== order.id);
    }

    const orderTotal = Number(order.total);
    const evaluation = evaluateSlipReading(extracted, {
      orderTotal,
      expectedReceiverName: paymentConfig?.accountName || null,
      isPreorder: order.isPreorder,
      slipTimeLimitMinutes: paymentConfig?.slipTimeLimitMinutes ?? 30,
      slipPreorderTimeLimitMinutes: paymentConfig?.slipPreorderTimeLimitMinutes ?? 360,
      isDuplicateRef,
    });

    const lineUserId = await resolveOrderLineUserId(order.lineUserId, order.customerPhone);
    const orderDisplayCode = order.orderNumber || order.id.slice(-6).toUpperCase();
    const baseSummary = {
      ...evaluation,
      fileName: saved.data.fileName,
      slipUrl: saved.data.fileUrl,
      provider: extracted.provider,
      extracted,
      orderTotal,
      orderNumber: orderDisplayCode,
    };

    if (evaluation.status === "APPROVED") {
      const queueInfo = await getNextBranchQueueInfo(order.branchId);
      await prisma.order.update({
        where: { id: order.id },
        data: {
          status: "PAID",
          queueNumber: queueInfo.queueNumber,
          paymentSlipUrl: saved.data.fileUrl,
          paymentVerifiedAt: new Date(),
          transactionRef: extracted.transRef || undefined,
          lineUserId: lineUserId ?? undefined,
        },
      });

      let pointsAwarded: { delta: number; balance: number } | null = null;
      if (lineUserId) {
        try {
          const award = await awardOrderPointsIfEligible({
            orderId: order.id,
            lineUserId,
            orderNumber: order.orderNumber,
          });
          if (award.awarded) pointsAwarded = { delta: award.delta, balance: award.balance };
        } catch (err: unknown) {
          console.error("Failed to award loyalty points on web slip:", err);
        }
      }

      const lineNotification = await sendSlipApprovedLineNotice({
        lineUserId,
        branchId: order.branchId,
        orderNumber: orderDisplayCode,
        queueNumber: queueInfo.queueNumber,
        orderTotal,
        ordersAhead: queueInfo.ordersAhead,
        estWaitMinutes: queueInfo.estWaitMinutes,
        pointsAwarded,
      });

      revalidatePath(`/checkout/success/${orderId}`);
      revalidatePath("/admin/orders");
      revalidatePath(`/admin/orders/${orderId}`);

      return {
        ok: true,
        summary: { ...baseSummary, queueNumber: queueInfo.queueNumber, pointsAwarded, lineNotification },
      };
    }

    if (evaluation.status === "MANUAL_REVIEW") {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentSlipUrl: saved.data.fileUrl, lineUserId: lineUserId ?? undefined },
      });

      const lineNotification = await sendSlipManualReviewLineNotice({
        lineUserId,
        branchId: order.branchId,
        orderNumber: orderDisplayCode,
        orderTotal,
        reason: evaluation.reason,
      });

      revalidatePath(`/checkout/success/${orderId}`);
      revalidatePath("/admin/orders");
      revalidatePath(`/admin/orders/${orderId}`);

      return {
        ok: true,
        summary: { ...baseSummary, queueNumber: null, pointsAwarded: null, lineNotification },
      };
    }

    return {
      ok: true,
      summary: {
        ...baseSummary,
        queueNumber: null,
        pointsAwarded: null,
        lineNotification: {
          attempted: false,
          sent: false,
          reason: "ยังไม่ได้ส่งแจ้งเตือน LINE เนื่องจากข้อมูลสลิปไม่ตรงกับยอดสั่งซื้อ",
        },
      },
    };
  } catch (error: unknown) {
    console.error("Upload slip failed:", error);
    return { ok: false, error: "ไม่สามารถอัปโหลดหรือตรวจสอบไฟล์ได้ กรุณาลองใหม่อีกครั้ง" };
  }
}
