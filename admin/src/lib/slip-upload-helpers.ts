import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { computeSlipImageHash, readPaymentSlip } from "@/lib/slip-reader";
import {
  evaluateSlipReading,
  type ExtractedSlipData,
  type PersistedSlipVerificationData,
  type SlipEvaluationResult,
} from "@/lib/slip-verification-rules";

export interface SlipVerificationRunInput {
  orderId: string;
  orderTotal: number;
  orderCreatedAt: Date;
  isPreorder: boolean;
  originalBuffer: Buffer;
}

export interface SlipVerificationRunOutput {
  slipImageHash: string;
  extracted: ExtractedSlipData;
  evaluation: SlipEvaluationResult;
  verificationJson: Prisma.InputJsonValue;
}

export async function runWebSlipVerification(
  input: SlipVerificationRunInput
): Promise<SlipVerificationRunOutput> {
  const slipImageHash = computeSlipImageHash(input.originalBuffer);
  const paymentConfig = await prisma.paymentConfig.findFirst({
    where: { isDefault: true },
    orderBy: { createdAt: "desc" },
  });

  const extracted = await readPaymentSlip(input.originalBuffer, paymentConfig);

  let isDuplicateRef = false;
  if (extracted.transRef) {
    const existingByRef = await prisma.order.findUnique({
      where: { transactionRef: extracted.transRef },
      select: { id: true },
    });
    isDuplicateRef = Boolean(existingByRef && existingByRef.id !== input.orderId);
  }

  const existingByImage = await prisma.order.findFirst({
    where: {
      slipImageHash,
      id: { not: input.orderId },
      status: { not: "CANCELLED" },
    },
    select: { id: true },
  });
  const isDuplicateImage = Boolean(existingByImage);

  const evaluation = evaluateSlipReading(extracted, {
    orderTotal: input.orderTotal,
    expectedReceiverName: paymentConfig?.accountName || null,
    expectedPromptpayNumber: paymentConfig?.promptpayNumber || null,
    expectedAccountNumber: paymentConfig?.accountNumber || null,
    orderCreatedAt: input.orderCreatedAt,
    isPreorder: input.isPreorder,
    slipTimeLimitMinutes: paymentConfig?.slipTimeLimitMinutes ?? 30,
    slipPreorderTimeLimitMinutes: paymentConfig?.slipPreorderTimeLimitMinutes ?? 360,
    isDuplicateRef,
    isDuplicateImage,
  });

  const persisted: PersistedSlipVerificationData = {
    status: evaluation.status,
    provider: extracted.provider,
    readable: evaluation.readable,
    headline: evaluation.headline,
    reason: evaluation.reason,
    verifiedAt: new Date().toISOString(),
    orderTotal: input.orderTotal,
    extracted,
    checks: evaluation.checks,
  };

  return {
    slipImageHash,
    extracted,
    evaluation,
    verificationJson: persisted as unknown as Prisma.InputJsonValue,
  };
}
