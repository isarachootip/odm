export type SupportedImageMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/gif";

const DEFAULT_GEMINI_MODELS: readonly string[] = [
  "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-2.5-flash-lite",
];

export function detectImageMimeType(buffer: Buffer): SupportedImageMimeType {
  if (buffer.length >= 8) {
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return "image/png";
    }
    if (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    ) {
      return "image/webp";
    }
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

export function extractJsonObjectText(rawText: string): string {
  const withoutFences = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
  const firstBrace = withoutFences.indexOf("{");
  const lastBrace = withoutFences.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return withoutFences.slice(firstBrace, lastBrace + 1);
  }
  return withoutFences;
}
