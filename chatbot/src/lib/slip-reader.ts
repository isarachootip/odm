import crypto from "crypto";
import type { ExtractedSlipData } from "./slip-verification-types";
import { analyzePaymentSlip } from "./gemini-vision";
import { verifySlip } from "./slip-verifier";

export interface SlipReaderConfig {
  isSlipokEnabled: boolean;
  slipokBranchId?: string | null;
  slipokApiKey?: string | null;
}

export function computeSlipImageHash(imageBuffer: Buffer): string {
  return crypto.createHash("sha256").update(imageBuffer).digest("hex");
}

export async function readPaymentSlip(
  imageBuffer: Buffer,
  config: SlipReaderConfig | null
): Promise<ExtractedSlipData> {
  if (config?.isSlipokEnabled) {
    const branchId = config.slipokBranchId || process.env.SLIPOK_BRANCH_ID || "";
    const apiKey = config.slipokApiKey || process.env.SLIPOK_API_KEY || "";
    const slipOkResult = await verifySlip(imageBuffer, branchId, apiKey);

    if (!slipOkResult.serviceUnavailable) {
      if (slipOkResult.isValid) {
        return {
          isSlip: true,
          amount: slipOkResult.amount > 0 ? slipOkResult.amount : null,
          date: slipOkResult.date || null,
          time: slipOkResult.time || null,
          bank: slipOkResult.bank || null,
          sender: slipOkResult.sender || null,
          receiver: slipOkResult.receiver || null,
          receiverAccount: slipOkResult.receiverAccount || null,
          transRef: slipOkResult.transRef || null,
          confidence: "high",
          provider: "SLIPOK",
          readFailed: false,
        };
      }

      return {
        isSlip: false,
        amount: null,
        date: null,
        time: null,
        bank: null,
        sender: null,
        receiver: null,
        receiverAccount: null,
        transRef: null,
        confidence: "low",
        provider: "SLIPOK",
        readFailed: false,
        rawError: slipOkResult.message || "SlipOK ไม่สามารถยืนยัน QR บนสลิปได้",
      };
    }
  }

  const analysis = await analyzePaymentSlip(imageBuffer);
  const provider =
    analysis.readFailed && !process.env.GEMINI_API_KEY?.trim() ? "NONE" : "GEMINI_VISION";

  return {
    isSlip: analysis.isSlip,
    amount: analysis.amount,
    date: analysis.date || null,
    time: analysis.time || null,
    bank: analysis.bank || null,
    sender: analysis.sender || null,
    receiver: analysis.receiver || null,
    receiverAccount: analysis.receiverAccount || null,
    transRef: analysis.refNumber || null,
    confidence: analysis.confidence,
    provider,
    readFailed: Boolean(analysis.readFailed),
    rawError: analysis.rawError || null,
  };
}
