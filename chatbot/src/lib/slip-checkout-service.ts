import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { ensureSlipSchema } from "./ensure-schema";
import { computeSlipImageHash, readPaymentSlip } from "./slip-reader";
import { evaluateSlipReading } from "./slip-verification-rules";
import type {
  ExtractedSlipData,
  PersistedSlipVerificationData,
  SlipEvaluationResult,
} from "./slip-verification-types";

export interface LineSlipOrderContext {
  id: string;
  total: number;
  createdAt: Date;
  isPreorder: boolean;
}

export interface LineSlipVerificationOutcome {
  evaluation: SlipEvaluationResult;
  extracted: ExtractedSlipData;
  slipImageHash: string;
  transactionRefToSave: string | null;
  verificationJson: Prisma.InputJsonValue;
  replyText: string;
}

function buildLineReplyText(
  evaluation: SlipEvaluationResult,
  extracted: ExtractedSlipData,
  orderTotal: number
): string {
  const details: string[] = [];
  if (typeof extracted.amount === "number") {
    details.push(`• ยอดที่อ่านได้: ${extracted.amount.toLocaleString("th-TH")} บาท (ยอดสั่งซื้อ ${orderTotal.toLocaleString("th-TH")} บาท)`);
  }
  if (extracted.receiver) details.push(`• ผู้รับโอน: ${extracted.receiver}`);
  if (extracted.receiverAccount) details.push(`• บัญชี/พร้อมเพย์ผู้รับ: ${extracted.receiverAccount}`);
  if (extracted.date || extracted.time) {
    details.push(`• วัน-เวลาโอน: ${[extracted.date, extracted.time].filter(Boolean).join(" ")}`);
  }
  if (extracted.transRef) details.push(`• รหัสอ้างอิง: ${extracted.transRef}`);

  const detailBlock = details.length > 0 ? `\n\nข้อมูลที่อ่านได้:\n${details.join("\n")}` : "";

  if (evaluation.status === "MISMATCH") {
    return `❌ ${evaluation.headline}\nสาเหตุ: ${evaluation.reason}${detailBlock}\n\n${evaluation.nextStepText}`;
  }

  return `⏳ ${evaluation.headline}\nสาเหตุ: ${evaluation.reason}${detailBlock}\n\n${evaluation.nextStepText}`;
}

export async function verifyOrderSlipForLine(
  order: LineSlipOrderContext,
  imageBuffer: Buffer
): Promise<LineSlipVerificationOutcome> {
  await ensureSlipSchema();

  const slipImageHash = computeSlipImageHash(imageBuffer);
  const paymentConfig = await prisma.paymentConfig.findFirst({
    where: { isDefault: true },
    orderBy: { createdAt: "desc" },
  });

  const extracted = await readPaymentSlip(imageBuffer, paymentConfig);

  let isDuplicateRef = false;
  if (extracted.transRef) {
    const existingByRef = await prisma.order.findUnique({
      where: { transactionRef: extracted.transRef },
      select: { id: true },
    });
    isDuplicateRef = Boolean(existingByRef && existingByRef.id !== order.id);
  }

  const existingByImage = await prisma.order.findFirst({
    where: {
      slipImageHash,
      id: { not: order.id },
      status: { not: "CANCELLED" },
    },
    select: { id: true },
  });
  const isDuplicateImage = Boolean(existingByImage);

  const evaluation = evaluateSlipReading(extracted, {
    orderTotal: order.total,
    expectedReceiverName: paymentConfig?.accountName || null,
    expectedPromptpayNumber: paymentConfig?.promptpayNumber || null,
    expectedAccountNumber: paymentConfig?.accountNumber || null,
    orderCreatedAt: order.createdAt,
    isPreorder: order.isPreorder,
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
    orderTotal: order.total,
    extracted,
    checks: evaluation.checks,
  };

  return {
    evaluation,
    extracted,
    slipImageHash,
    transactionRefToSave: extracted.transRef || null,
    verificationJson: persisted as unknown as Prisma.InputJsonValue,
    replyText: buildLineReplyText(evaluation, extracted, order.total),
  };
}
