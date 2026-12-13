import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  evaluateSlipReading,
  normalizeAccountName,
  resolveSlipImageUrl,
} from "./slip-verification-rules.ts";

describe("slip verification rules", () => {
  const baseContext = {
    orderTotal: 30,
    expectedReceiverName: "นาย อิศระ ชูทิพย์",
    expectedPromptpayNumber: "081-234-5678",
    expectedAccountNumber: "123-4-56789-0",
    orderCreatedAt: new Date("2026-12-13T14:18:00+07:00"),
    isPreorder: false,
    slipTimeLimitMinutes: 30,
    slipPreorderTimeLimitMinutes: 360,
    orderTimeSkewMinutes: 5,
    futureSkewMinutes: 5,
    isDuplicateRef: false,
    isDuplicateImage: false,
    now: new Date("2026-12-13T14:25:00+07:00"),
  };

  const validSlip = {
    isSlip: true,
    amount: 30,
    date: "2026-12-13",
    time: "14:20",
    bank: "KBank",
    sender: "สมควร บ้านนี้",
    receiver: "นาย อิศระ ชูทิพย์",
    receiverAccount: "xxx-xxx-5678",
    transRef: "REF20261213001",
    confidence: "high",
    provider: "SLIPOK",
    readFailed: false,
  };

  it("normalizes Thai and English honorifics and spaces in account names", () => {
    assert.equal(normalizeAccountName("นาย อิศระ ชูทิพย์"), "อิศระชูทิพย์");
    assert.equal(normalizeAccountName("Mr. Isara  Choothip"), "isarachoothip");
  });

  it("approves readable SlipOK slip when amount, receiver, time, and ref are valid", () => {
    const result = evaluateSlipReading(validSlip, baseContext);
    assert.equal(result.status, "APPROVED");
    assert.equal(result.readable, true);
    assert.ok(result.checks.every((check) => check.passed === true));
  });

  it("approves Gemini Vision slip flexibly when receiver account matches even if name is unreadable", () => {
    const result = evaluateSlipReading(
      {
        ...validSlip,
        provider: "GEMINI_VISION",
        confidence: "medium",
        receiver: null,
        receiverAccount: "xxx-xxx-5678",
      },
      baseContext
    );
    assert.equal(result.status, "APPROVED");
  });

  it("rejects as MISMATCH when image is explicitly not a slip", () => {
    const result = evaluateSlipReading(
      {
        isSlip: false,
        amount: null,
        date: null,
        time: null,
        bank: null,
        sender: null,
        receiver: null,
        receiverAccount: null,
        transRef: null,
        confidence: "high",
        provider: "GEMINI_VISION",
        readFailed: false,
        rawError: "ภาพที่อัปโหลดไม่ใช่สลิปการโอนเงิน",
      },
      baseContext
    );
    assert.equal(result.status, "MISMATCH");
    assert.equal(result.readable, true);
  });

  it("routes system/API failures (readFailed or provider NONE) to MANUAL_REVIEW", () => {
    const result = evaluateSlipReading(
      {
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
        provider: "GEMINI_VISION",
        readFailed: true,
        rawError: "โควต้า AI อ่านสลิปเต็มชั่วคราว",
      },
      baseContext
    );
    assert.equal(result.status, "MANUAL_REVIEW");
    assert.equal(result.readable, false);
    assert.match(result.reason, /โควต้า/);
  });

  it("rejects as MISMATCH when slip amount does not match order total", () => {
    const result = evaluateSlipReading(
      { ...validSlip, amount: 28, provider: "GEMINI_VISION" },
      baseContext
    );
    assert.equal(result.status, "MISMATCH");
    assert.equal(result.readable, true);
    assert.match(result.reason, /28/);
    assert.match(result.reason, /30/);
  });

  it("rejects as MISMATCH when transaction reference or image hash was already used", () => {
    const dupRef = evaluateSlipReading(validSlip, { ...baseContext, isDuplicateRef: true });
    assert.equal(dupRef.status, "MISMATCH");
    assert.match(dupRef.reason, /REF20261213001/);

    const dupImg = evaluateSlipReading(
      { ...validSlip, transRef: null },
      { ...baseContext, isDuplicateImage: true }
    );
    assert.equal(dupImg.status, "MISMATCH");
  });

  it("routes to MANUAL_REVIEW when date or time is missing (fail-closed)", () => {
    const result = evaluateSlipReading(
      { ...validSlip, provider: "GEMINI_VISION", date: null, time: null },
      baseContext
    );
    assert.equal(result.status, "MANUAL_REVIEW");
    const timeCheck = result.checks.find((c) => c.label.includes("เวลา"));
    assert.equal(timeCheck?.passed, false);
  });

  it("routes to MANUAL_REVIEW when receiver name and account are both unreadable", () => {
    const result = evaluateSlipReading(
      { ...validSlip, provider: "GEMINI_VISION", receiver: null, receiverAccount: null },
      baseContext
    );
    assert.equal(result.status, "MANUAL_REVIEW");
    const rcvCheck = result.checks.find((c) => c.label.includes("ผู้รับ"));
    assert.equal(rcvCheck?.passed, false);
  });

  it("enforces 5-minute buffer before order creation time", () => {
    // 4 minutes before orderCreatedAt (14:18 -> 14:14) => APPROVED
    const withinBuffer = evaluateSlipReading(
      { ...validSlip, time: "14:14" },
      baseContext
    );
    assert.equal(withinBuffer.status, "APPROVED");

    // 6 minutes before orderCreatedAt (14:18 -> 14:12) => MANUAL_REVIEW
    const tooEarly = evaluateSlipReading(
      { ...validSlip, time: "14:12" },
      baseContext
    );
    assert.equal(tooEarly.status, "MANUAL_REVIEW");
    assert.match(tooEarly.reason, /ก่อนเวลาสั่งซื้อ/);
  });

  it("enforces 5-minute buffer against future slip timestamps", () => {
    // 4 minutes ahead of now (14:25 -> 14:29) => APPROVED
    const slightClockSkew = evaluateSlipReading(
      { ...validSlip, time: "14:29" },
      baseContext
    );
    assert.equal(slightClockSkew.status, "APPROVED");

    // 6 minutes ahead of now (14:25 -> 14:31) => MANUAL_REVIEW
    const futureSlip = evaluateSlipReading(
      { ...validSlip, time: "14:31" },
      baseContext
    );
    assert.equal(futureSlip.status, "MANUAL_REVIEW");
    assert.match(futureSlip.reason, /อนาคต|ล่วงหน้า/);
  });

  it("routes expired slip to MANUAL_REVIEW for standard orders but approves within preorder limit", () => {
    const oldSlip = { ...validSlip, time: "12:00", provider: "GEMINI_VISION" };

    const standardResult = evaluateSlipReading(oldSlip, {
      ...baseContext,
      orderCreatedAt: new Date("2026-12-13T11:58:00+07:00"),
    });
    assert.equal(standardResult.status, "MANUAL_REVIEW");

    const preorderResult = evaluateSlipReading(oldSlip, {
      ...baseContext,
      orderCreatedAt: new Date("2026-12-13T11:58:00+07:00"),
      isPreorder: true,
    });
    assert.equal(preorderResult.status, "APPROVED");
  });

  it("routes low-confidence Gemini reading to MANUAL_REVIEW even when fields look okay", () => {
    const result = evaluateSlipReading(
      { ...validSlip, provider: "GEMINI_VISION", confidence: "low" },
      baseContext
    );
    assert.equal(result.status, "MANUAL_REVIEW");
  });

  it("normalizes slip image URLs for both local and remote storage", () => {
    assert.equal(
      resolveSlipImageUrl("/api/uploads/slips/order-1.jpg"),
      "/api/uploads/slips/order-1.jpg"
    );
    assert.equal(
      resolveSlipImageUrl("https://chat.mamsoi8.online/uploads/slips/a.jpg"),
      "https://chat.mamsoi8.online/uploads/slips/a.jpg"
    );
    assert.equal(
      resolveSlipImageUrl("slips/legacy.jpg"),
      "/uploads/slips/legacy.jpg"
    );
  });
});
