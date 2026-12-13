import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  detectImageMimeType,
  extractJsonObjectText,
  isModelUnavailableError,
  resolveGeminiModelCandidates,
} from "./gemini-vision-helpers";

export type SlipAnalysisResult = {
  amount: number | null;
  date: string;
  time: string;
  bank?: string;
  sender?: string;
  receiver?: string;
  receiverAccount?: string;
  refNumber?: string;
  confidence: "high" | "medium" | "low";
  isSlip: boolean;
  readFailed?: boolean;
  rawError?: string;
};

interface RawSlipAnalysis {
  isSlip?: boolean;
  amount?: number | string | null;
  date?: string | null;
  time?: string | null;
  bank?: string | null;
  sender?: string | null;
  receiver?: string | null;
  receiverAccount?: string | null;
  refNumber?: string | null;
  confidence?: string | null;
}

export function parseSlipAmount(value: number | string | null | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function normalizeConfidence(value: string | null | undefined): "high" | "medium" | "low" {
  if (value === "high" || value === "medium" || value === "low") return value;
  return "low";
}

const SLIP_EXTRACTION_PROMPT = `Analyze this image. Is it a Thai bank payment slip / transfer receipt?
If yes, extract the following information:
1. amount (Thai Baht, numbers only)
2. date (YYYY-MM-DD format in Gregorian calendar; convert Buddhist year BE by subtracting 543)
3. time (HH:MM format in 24-hour clock)
4. bank (e.g. KBank, SCB, BBL, Krungthai, Krungsri, TTB, GSB)
5. sender (Sender Name if available)
6. receiver (Receiver Name if available)
7. receiverAccount (Receiver PromptPay phone number or bank account number as shown on slip, keeping mask characters such as xxx-xxx-1234 or xxx-x-x1234-x)
8. refNumber (Reference Number / Transaction ID)

Return ONLY a raw JSON object (no markdown code block) with this structure:
{
  "isSlip": boolean,
  "amount": number | null,
  "date": "YYYY-MM-DD" | null,
  "time": "HH:MM" | null,
  "bank": string | null,
  "sender": string | null,
  "receiver": string | null,
  "receiverAccount": string | null,
  "refNumber": string | null,
  "confidence": "high" | "medium" | "low"
}`;

export async function analyzePaymentSlip(imageBuffer: Buffer): Promise<SlipAnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  if (!apiKey) {
    console.error("Gemini Vision Error: GEMINI_API_KEY is not configured.");
    return {
      isSlip: false,
      amount: null,
      date: "",
      time: "",
      confidence: "low",
      readFailed: true,
      rawError: "ยังไม่ได้ตั้งค่า GEMINI_API_KEY หรือ SlipOK สำหรับอ่านสลิปอัตโนมัติ",
    };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const mimeType = detectImageMimeType(imageBuffer);
    const imageBase64 = imageBuffer.toString("base64");
    const modelCandidates = resolveGeminiModelCandidates(process.env.GEMINI_MODEL);

    let rawText: string | null = null;
    let lastError: unknown = null;

    for (const modelName of modelCandidates) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0,
          },
        });
        const result = await model.generateContent([
          SLIP_EXTRACTION_PROMPT,
          { inlineData: { data: imageBase64, mimeType } },
        ]);
        rawText = result.response.text();
        break;
      } catch (modelErr: unknown) {
        lastError = modelErr;
        if (!isModelUnavailableError(modelErr)) {
          throw modelErr;
        }
        console.warn(`Gemini model "${modelName}" unavailable, trying fallback...`);
      }
    }

    if (rawText === null) {
      throw lastError ?? new Error("No available Gemini model could analyze the slip");
    }

    const parsed = JSON.parse(extractJsonObjectText(rawText)) as RawSlipAnalysis;
    return {
      isSlip: Boolean(parsed.isSlip),
      amount: parseSlipAmount(parsed.amount),
      date: parsed.date || "",
      time: parsed.time || "",
      bank: parsed.bank || undefined,
      sender: parsed.sender || undefined,
      receiver: parsed.receiver || undefined,
      receiverAccount: parsed.receiverAccount || undefined,
      refNumber: parsed.refNumber || undefined,
      confidence: normalizeConfidence(parsed.confidence),
      readFailed: false,
      rawError: parsed.isSlip ? undefined : "ภาพที่อัปโหลดไม่ใช่สลิปการโอนเงินของธนาคาร",
    };
  } catch (error: unknown) {
    console.error("Gemini Vision Error:", error);
    return {
      isSlip: false,
      amount: null,
      date: "",
      time: "",
      confidence: "low",
      readFailed: true,
      rawError: "ระบบ AI อ่านสลิปขัดข้องชั่วคราว จึงส่งให้แอดมินตรวจสอบแทน",
    };
  }
}
