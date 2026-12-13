import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  detectImageMimeType,
  extractJsonObjectText,
  isModelUnavailableError,
  resolveGeminiModelCandidates,
} from "./gemini-vision-helpers";

export type SlipAnalysisResult = {
  amount: number;
  date: string;
  time: string;
  bank?: string;
  sender?: string;
  receiver?: string;
  refNumber?: string;
  confidence: "high" | "medium" | "low";
  isSlip: boolean;
};

interface RawSlipAnalysis {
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

function parseAmount(value: number | string | null | undefined): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function normalizeConfidence(value: string | null | undefined): "high" | "medium" | "low" {
  if (value === "high" || value === "medium" || value === "low") return value;
  return "low";
}

export async function analyzePaymentSlip(imageBuffer: Buffer): Promise<SlipAnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  if (!apiKey) {
    console.error("Gemini Vision Error: GEMINI_API_KEY is not configured.");
    return { isSlip: false, amount: 0, date: "", time: "", confidence: "low" };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const mimeType = detectImageMimeType(imageBuffer);
    const imageBase64 = imageBuffer.toString("base64");
    const modelCandidates = resolveGeminiModelCandidates(process.env.GEMINI_MODEL);

    const prompt = `
Analyze this image. Is it a Thai bank payment slip / transfer receipt?
If yes, extract the following information:
1. Amount (Thai Baht, numbers only)
2. Date (YYYY-MM-DD format in Gregorian calendar; convert Buddhist year BE by subtracting 543)
3. Time (HH:MM format in 24-hour clock)
4. Bank Name (e.g. KBank, SCB, BBL, Krungthai, Krungsri, TTB, GSB)
5. Sender Name (if available)
6. Receiver Name (if available)
7. Reference Number / Transaction ID

Return ONLY a raw JSON object (no markdown code block) with this structure:
{
  "isSlip": boolean,
  "amount": number,
  "date": "YYYY-MM-DD",
  "time": "HH:MM",
  "bank": "string",
  "sender": "string",
  "receiver": "string",
  "refNumber": "string",
  "confidence": "high" | "medium" | "low"
}

If it's NOT a payment slip, set "isSlip" to false.
`;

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
      throw lastError ?? new Error("No available Gemini model could analyze the slip");
    }

    const parsed = JSON.parse(extractJsonObjectText(rawText)) as RawSlipAnalysis;
    return {
      isSlip: Boolean(parsed.isSlip),
      amount: parseAmount(parsed.amount),
      date: parsed.date || "",
      time: parsed.time || "",
      bank: parsed.bank || undefined,
      sender: parsed.sender || undefined,
      receiver: parsed.receiver || undefined,
      refNumber: parsed.refNumber || undefined,
      confidence: normalizeConfidence(parsed.confidence),
    };
  } catch (error: unknown) {
    console.error("Gemini Vision Error:", error);
    return {
      isSlip: false,
      amount: 0,
      date: "",
      time: "",
      confidence: "low",
    };
  }
}
