import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  detectImageMimeType,
  extractJsonObjectText,
  resolveGeminiModelCandidates,
} from "./gemini-vision-helpers.ts";

describe("chatbot gemini vision helpers", () => {
  it("detects image MIME type from buffer magic bytes", () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe1]);
    assert.equal(detectImageMimeType(png), "image/png");
    assert.equal(detectImageMimeType(jpeg), "image/jpeg");
  });

  it("prioritizes configured GEMINI_MODEL with active flash fallbacks", () => {
    const models = resolveGeminiModelCandidates("gemini-3.5-flash-lite");
    assert.equal(models[0], "gemini-3.5-flash-lite");
    assert.ok(models.includes("gemini-2.5-flash"));
    assert.ok(!models.includes("gemini-2.0-flash"));
  });

  it("extracts JSON cleanly from fenced model output", () => {
    const cleaned = extractJsonObjectText('```json\n{"isSlip":true,"amount":120}\n```');
    assert.deepEqual(JSON.parse(cleaned), { isSlip: true, amount: 120 });
  });
});
