import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  detectImageMimeType,
  extractJsonObjectText,
  formatGeminiReadError,
  isModelUnavailableError,
  resolveGeminiModelCandidates,
} from "./slip-gemini-helpers.ts";

describe("slip gemini helpers", () => {
  it("detects PNG, JPEG, WEBP, and GIF magic bytes accurately", () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const webp = Buffer.from("RIFF\x24\x00\x00\x00WEBPVP8 ", "binary");
    const gif = Buffer.from("GIF89a\x01\x00", "binary");
    const unknown = Buffer.from([0x01, 0x02, 0x03, 0x04]);

    assert.equal(detectImageMimeType(png), "image/png");
    assert.equal(detectImageMimeType(jpeg), "image/jpeg");
    assert.equal(detectImageMimeType(webp), "image/webp");
    assert.equal(detectImageMimeType(gif), "image/gif");
    assert.equal(detectImageMimeType(unknown), "image/jpeg");
  });

  it("builds deduplicated model candidates with env override first", () => {
    assert.deepEqual(resolveGeminiModelCandidates(undefined), [
      "gemini-2.5-flash",
      "gemini-flash-latest",
      "gemini-2.5-flash-lite",
    ]);

    assert.deepEqual(resolveGeminiModelCandidates("gemini-3-flash-preview"), [
      "gemini-3-flash-preview",
      "gemini-2.5-flash",
      "gemini-flash-latest",
      "gemini-2.5-flash-lite",
    ]);

    assert.deepEqual(resolveGeminiModelCandidates("gemini-2.5-flash"), [
      "gemini-2.5-flash",
      "gemini-flash-latest",
      "gemini-2.5-flash-lite",
    ]);
  });

  it("identifies retired or 404 model errors for fallback", () => {
    assert.equal(
      isModelUnavailableError(new Error("[404 Not Found] models/gemini-2.0-flash is not found")),
      true
    );
    assert.equal(
      isModelUnavailableError(new Error("[400 Bad Request] API_KEY_INVALID")),
      false
    );
  });

  it("formats Gemini API errors into clear Thai diagnostics", () => {
    assert.match(
      formatGeminiReadError(new Error("[400 Bad Request] API key not valid API_KEY_INVALID")),
      /GEMINI_API_KEY/
    );
    assert.match(
      formatGeminiReadError(new Error("[429 Too Many Requests] RESOURCE_EXHAUSTED quota")),
      /โควต้า/
    );
    assert.match(
      formatGeminiReadError(new Error("[404 Not Found] model not found")),
      /โมเดล AI/
    );
  });

  it("extracts raw JSON object from markdown fences or surrounding text", () => {
    assert.equal(
      extractJsonObjectText('```json\n{"isSlip": true, "amount": 50}\n```'),
      '{"isSlip": true, "amount": 50}'
    );
    assert.equal(
      extractJsonObjectText('Result:\n{"isSlip": false, "amount": null}\nDone.'),
      '{"isSlip": false, "amount": null}'
    );
  });
});
