import crypto from "crypto";
import type { ExtractedSlipData } from "@/lib/slip-verification-types";
import { parseSlipAmount, readSlipWithGeminiVision } from "@/lib/slip-gemini-reader";
import { detectImageMimeType } from "@/lib/slip-gemini-helpers";

export interface SlipReaderConfig {
  isSlipokEnabled: boolean;
  slipokBranchId?: string | null;
  slipokApiKey?: string | null;
}

interface SlipOkParty {
  displayName?: string;
  name?: string;
  proxy?: { type?: string; value?: string };
  account?: { type?: string; value?: string };
}

interface SlipOkResponse {
  success?: boolean;
  message?: string;
  data?: {
    amount?: number;
    transDate?: string;
    transTime?: string;
    sendingBank?: string;
    transRef?: string;
    sender?: SlipOkParty;
    receiver?: SlipOkParty;
  };
}

const SLIPOK_API_URL = "https://api.slipok.com/api/line/apikey";

export function computeSlipImageHash(imageBuffer: Buffer): string {
  return crypto.createHash("sha256").update(imageBuffer).digest("hex");
}

function normalizeSlipOkDate(rawDate: string | undefined): string | null {
  if (!rawDate) return null;
  const digits = rawDate.replace(/\D/g, "");
  if (digits.length === 8) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
  }
  return rawDate;
}

function extractSlipOkReceiverAccount(receiver: SlipOkParty | undefined): string | null {
  return receiver?.proxy?.value?.trim() || receiver?.account?.value?.trim() || null;
}

async function readWithSlipOk(
  imageBuffer: Buffer,
  branchId: string,
  apiKey: string
): Promise<{ available: boolean; data?: ExtractedSlipData }> {
  if (!branchId.trim() || !apiKey.trim()) return { available: false };

  try {
    const form = new FormData();
    const mimeType = detectImageMimeType(imageBuffer);
    const ext = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
    const blob = new Blob([new Uint8Array(imageBuffer)], { type: mimeType });
    form.append("files", blob, `slip.${ext}`);

    const response = await fetch(`${SLIPOK_API_URL}/${branchId.trim()}`, {
      method: "POST",
      headers: { "x-authorization": apiKey.trim() },
      body: form,
    });

    if (response.status >= 500) return { available: false };

    const payload = (await response.json()) as SlipOkResponse;
    if (payload.success && payload.data) {
      return {
        available: true,
        data: {
          isSlip: true,
          amount: parseSlipAmount(payload.data.amount),
          date: normalizeSlipOkDate(payload.data.transDate),
          time: payload.data.transTime?.slice(0, 5) || null,
          bank: payload.data.sendingBank || null,
          sender: payload.data.sender?.displayName || payload.data.sender?.name || null,
          receiver: payload.data.receiver?.displayName || payload.data.receiver?.name || null,
          receiverAccount: extractSlipOkReceiverAccount(payload.data.receiver),
          transRef: payload.data.transRef || null,
          confidence: "high",
          provider: "SLIPOK",
          readFailed: false,
        },
      };
    }

    return {
      available: true,
      data: {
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
        rawError: payload.message || "SlipOK ไม่สามารถยืนยัน QR บนสลิปได้",
      },
    };
  } catch (err: unknown) {
    console.error("SlipOK request failed, falling back to Gemini Vision:", err);
    return { available: false };
  }
}

export async function readPaymentSlip(
  imageBuffer: Buffer,
  config: SlipReaderConfig | null
): Promise<ExtractedSlipData> {
  if (config?.isSlipokEnabled) {
    const branchId = config.slipokBranchId || process.env.SLIPOK_BRANCH_ID || "";
    const apiKey = config.slipokApiKey || process.env.SLIPOK_API_KEY || "";
    const slipOkResult = await readWithSlipOk(imageBuffer, branchId, apiKey);
    if (slipOkResult.available && slipOkResult.data) {
      return slipOkResult.data;
    }
  }

  return readSlipWithGeminiVision(imageBuffer);
}
