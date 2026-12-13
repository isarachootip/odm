export type SupportedSlipImageMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/gif";

const DEFAULT_GEMINI_MODELS: readonly string[] = [
  "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-2.5-flash-lite",
];

export function detectImageMimeType(buffer: Buffer): SupportedSlipImageMimeType {
  if (buffer.length >= 8) {
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return "image/png";
    }
    // WEBP: "RIFF" ... "WEBP"
    if (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    ) {
      return "image/webp";
    }
    // GIF: "GIF8"
    if (buffer.toString("ascii", 0, 4) === "GIF8") {
      return "image/gif";
    }
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  return "image/jpeg";
}

export function resolveGeminiModelCandidates(envModel?: string | null): string[] {
  const candidates: string[] = [];
  const trimmed = envModel?.trim();
  if (trimmed) {
    candidates.push(trimmed);
  }
  for (const model of DEFAULT_GEMINI_MODELS) {
    if (!candidates.includes(model)) {
      candidates.push(model);
    }
  }
  return candidates;
}

export function isModelUnavailableError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return /404|not found|no longer available|deprecated|unsupported model/i.test(message);
}

export function formatGeminiReadError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|API key not valid|401|403|PERMISSION_DENIED/i.test(message)) {
    return "GEMINI_API_KEY ไม่ถูกต้องหรือไม่มีสิทธิ์เข้าถึง จึงส่งให้แอดมินตรวจสอบแทน";
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(message)) {
    return "โควต้า AI อ่านสลิปเต็มชั่วคราว จึงส่งให้แอดมินตรวจสอบแทน";
  }
  if (isModelUnavailableError(err)) {
    return "โมเดล AI สำหรับอ่านสลิปไม่พร้อมใช้งาน จึงส่งให้แอดมินตรวจสอบแทน";
  }
  return "ระบบ AI อ่านสลิปขัดข้องชั่วคราว จึงส่งให้แอดมินตรวจสอบแทน";
}

export function extractJsonObjectText(rawText: string): string {
  const withoutFences = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
  const firstBrace = withoutFences.indexOf("{");
  const lastBrace = withoutFences.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return withoutFences.slice(firstBrace, lastBrace + 1);
  }
  return withoutFences;
}
