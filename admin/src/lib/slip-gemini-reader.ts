import { GoogleGenerativeAI } from "@google/generative-ai";
import type { ExtractedSlipData, SlipConfidence } from "@/lib/slip-verification-types";
import {
  detectImageMimeType,
  extractJsonObjectText,
  formatGeminiReadError,
  isModelUnavailableError,
  resolveGeminiModelCandidates,
} from "@/lib/slip-gemini-helpers";

interface GeminiSlipJson {
  isSlip?: boolean;
  amount?: number | string | null;
  date?: string | null;
  time?: string | null;
  bank?: string | null;
  sender?: string | null;
  receiver?: string | null;
  refNumber?: string | null;
  confidence?: string | null;
}

function normalizeConfidence(value: string | null | undefined): SlipConfidence {
  if (value === "high" || value === "medium" || value === "low") return value;
  return "low";
}

export function parseSlipAmount(value: number | string | null | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export async function readSlipWithGeminiVision(imageBuffer: Buffer): Promise<ExtractedSlipData> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      isSlip: false,
      amount: null,
      date: null,
      time: null,
      bank: null,
      sender: null,
      receiver: null,
      transRef: null,
      confidence: "low",
      provider: "NONE",
      rawError: "ยังไม่ได้ตั้งค่า GEMINI_API_KEY หรือ SlipOK สำหรับอ่านสลิปอัตโนมัติ",
    };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const mimeType = detectImageMimeType(imageBuffer);
    const imageBase64 = imageBuffer.toString("base64");
    const modelCandidates = resolveGeminiModelCandidates(process.env.GEMINI_MODEL);

    const prompt = `Analyze this image. Is it a Thai bank payment slip / transfer receipt?
If yes, extract:
1. amount (number only, Thai Baht)
2. date (YYYY-MM-DD in Gregorian calendar; convert Buddhist year BE by subtracting 543)
3. time (HH:MM in 24-hour format)
4. bank (e.g. KBank, SCB, BBL, Krungthai, Krungsri, TTB, GSB)
5. sender (Sender Name if visible)
6. receiver (Receiver Name if visible)
7. refNumber (Transaction reference / ID if visible)

Return ONLY raw JSON without markdown fences:
{
  "isSlip": boolean,
  "amount": number | null,
  "date": "YYYY-MM-DD" | null,
  "time": "HH:MM" | null,
  "bank": string | null,
  "sender": string | null,
  "receiver": string | null,
  "refNumber": string | null,
  "confidence": "high" | "medium" | "low"
}`;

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
          prompt,
          {
            inlineData: {
              data: imageBase64,
              mimeType,
            },
          },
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
      throw lastError ?? new Error("No available Gemini model could process the slip");
    }

    const cleaned = extractJsonObjectText(rawText);
    const parsed = JSON.parse(cleaned) as GeminiSlipJson;

    return {
      isSlip: Boolean(parsed.isSlip),
      amount: parseSlipAmount(parsed.amount),
      date: parsed.date || null,
      time: parsed.time || null,
      bank: parsed.bank || null,
      sender: parsed.sender || null,
      receiver: parsed.receiver || null,
      transRef: parsed.refNumber || null,
      confidence: normalizeConfidence(parsed.confidence),
      provider: "GEMINI_VISION",
      rawError: parsed.isSlip
        ? null
        : "ภาพที่อัปโหลดไม่ใช่สลิปการโอนเงิน หรือไม่สามารถอ่านข้อความบนสลิปได้",
    };
  } catch (err: unknown) {
    console.error("Gemini Vision slip read error:", err);
    return {
      isSlip: false,
      amount: null,
      date: null,
      time: null,
      bank: null,
      sender: null,
      receiver: null,
      transRef: null,
      confidence: "low",
      provider: "GEMINI_VISION",
      rawError: formatGeminiReadError(err),
    };
  }
}
