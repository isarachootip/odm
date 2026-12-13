import { detectImageMimeType } from "./gemini-vision-helpers";

const SLIPOK_API_URL = "https://api.slipok.com/api/line/apikey";

interface SlipOkParty {
  displayName?: string;
  name?: string;
  proxy?: { type?: string; value?: string };
  account?: { type?: string; value?: string };
}

interface SlipOkApiResponse {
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

export type SlipVerificationResult = {
  isValid: boolean;
  serviceUnavailable?: boolean;
  amount: number;
  date: string;
  time: string;
  bank?: string;
  sender: string;
  receiver: string;
  receiverAccount?: string;
  transRef: string;
  message?: string;
};

function normalizeSlipOkDate(rawDate: string | undefined): string {
  if (!rawDate) return "";
  const digits = rawDate.replace(/\D/g, "");
  if (digits.length === 8) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
  }
  return rawDate;
}

export async function verifySlip(
  imageBuffer: Buffer,
  branchId: string,
  apiKey: string
): Promise<SlipVerificationResult> {
  if (!branchId.trim() || !apiKey.trim()) {
    return {
      isValid: false,
      serviceUnavailable: true,
      amount: 0,
      date: "",
      time: "",
      sender: "",
      receiver: "",
      transRef: "",
      message: "SlipOK credentials not configured",
    };
  }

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

    if (response.status >= 500) {
      return {
        isValid: false,
        serviceUnavailable: true,
        amount: 0,
        date: "",
        time: "",
        sender: "",
        receiver: "",
        transRef: "",
        message: "SlipOK service temporarily unavailable",
      };
    }

    const payload = (await response.json()) as SlipOkApiResponse;
    if (payload.success && payload.data) {
      const receiverAccount =
        payload.data.receiver?.proxy?.value?.trim() ||
        payload.data.receiver?.account?.value?.trim() ||
        undefined;
      return {
        isValid: true,
        amount: Number(payload.data.amount) || 0,
        date: normalizeSlipOkDate(payload.data.transDate),
        time: payload.data.transTime?.slice(0, 5) || "",
        bank: payload.data.sendingBank || undefined,
        sender: payload.data.sender?.displayName || payload.data.sender?.name || "",
        receiver: payload.data.receiver?.displayName || payload.data.receiver?.name || "",
        receiverAccount,
        transRef: payload.data.transRef || "",
      };
    }

    return {
      isValid: false,
      amount: 0,
      date: "",
      time: "",
      sender: "",
      receiver: "",
      transRef: "",
      message: payload.message || "SlipOK ไม่สามารถยืนยัน QR บนสลิปได้",
    };
  } catch (error: unknown) {
    console.error("Slip Verification API Error:", error);
    return {
      isValid: false,
      serviceUnavailable: true,
      amount: 0,
      date: "",
      time: "",
      sender: "",
      receiver: "",
      transRef: "",
      message: "Error communicating with verification service",
    };
  }
}
