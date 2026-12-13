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
    isPreorder: false,
    slipTimeLimitMinutes: 30,
    slipPreorderTimeLimitMinutes: 360,
    isDuplicateRef: false,
    now: new Date("2026-12-13T14:25:00+07:00"),
  };

  it("normalizes Thai and English honorifics and spaces in account names", () => {
    assert.equal(normalizeAccountName("นาย อิศระ ชูทิพย์"), "อิศระชูทิพย์");
    assert.equal(normalizeAccountName("Mr. Isara  Choothip"), "isarachoothip");
  });

  it("approves readable SlipOK slip when amount, receiver, time, and ref are valid", () => {
    const result = evaluateSlipReading(
      {
        isSlip: true,
        amount: 30,
        date: "2026-12-13",
        time: "14:20",
        bank: "KBank",
        sender: "สมควร บ้านนี้",
        receiver: "นาย อิศระ ชูทิพย์",
        transRef: "REF20261213001",
        confidence: "high",
        provider: "SLIPOK",
      },
      baseContext
    );

    assert.equal(result.status, "APPROVED");
    assert.equal(result.readable, true);
    assert.ok(result.checks.every((check) => check.passed === true));
  });

  it("rejects as MISMATCH when slip amount does not match order total", () => {
    const result = evaluateSlipReading(
      {
        isSlip: true,
        amount: 25,
        date: "2026-12-13",
        time: "14:20",
        bank: "SCB",
        sender: "สมควร บ้านนี้",
        receiver: "อิศระ ชูทิพย์",
        transRef: "REF20261213002",
        confidence: "high",
        provider: "GEMINI_VISION",
      },
      baseContext
    );

    assert.equal(result.status, "MISMATCH");
    assert.equal(result.readable, true);
    assert.match(result.reason, /25/);
    assert.match(result.reason, /30/);
  });

  it("rejects as MISMATCH when transaction reference was already used", () => {
    const result = evaluateSlipReading(
      {
        isSlip: true,
        amount: 30,
        date: "2026-12-13",
        time: "14:20",
        bank: "KBank",
        sender: "สมควร บ้านนี้",
        receiver: "นาย อิศระ ชูทิพย์",
        transRef: "DUP-REF-999",
        confidence: "high",
        provider: "SLIPOK",
      },
      { ...baseContext, isDuplicateRef: true }
    );

    assert.equal(result.status, "MISMATCH");
    assert.equal(result.readable, true);
    assert.match(result.reason, /DUP-REF-999/);
  });

  it("routes unreadable or non-slip image to MANUAL_REVIEW with readable=false", () => {
    const result = evaluateSlipReading(
      {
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
        rawError: "ภาพไม่ชัดเจน ไม่พบข้อมูลการโอนเงิน",
      },
      baseContext
    );

    assert.equal(result.status, "MANUAL_REVIEW");
    assert.equal(result.readable, false);
    assert.match(result.reason, /ภาพไม่ชัดเจน/);
  });

  it("routes expired slip to MANUAL_REVIEW for standard orders but approves within preorder limit", () => {
    const oldSlip = {
      isSlip: true,
      amount: 30,
      date: "2026-12-13",
      time: "12:00",
      bank: "BBL",
      sender: "สมควร บ้านนี้",
      receiver: "อิศระ ชูทิพย์",
      transRef: "REF-OLD-1",
      confidence: "high",
      provider: "GEMINI_VISION",
    };

    const standardResult = evaluateSlipReading(oldSlip, baseContext);
    assert.equal(standardResult.status, "MANUAL_REVIEW");
    assert.equal(standardResult.readable, true);

    const preorderResult = evaluateSlipReading(oldSlip, {
      ...baseContext,
      isPreorder: true,
    });
    assert.equal(preorderResult.status, "APPROVED");
  });

  it("routes slip with mismatched receiver account name to MANUAL_REVIEW", () => {
    const result = evaluateSlipReading(
      {
        isSlip: true,
        amount: 30,
        date: "2026-12-13",
        time: "14:20",
        bank: "KBank",
        sender: "สมควร บ้านนี้",
        receiver: "นาย สมชาย ใจดี",
        transRef: "REF-WRONG-RCV",
        confidence: "high",
        provider: "GEMINI_VISION",
      },
      baseContext
    );

    assert.equal(result.status, "MANUAL_REVIEW");
    assert.equal(result.readable, true);
    const receiverCheck = result.checks.find((c) => c.label.includes("ผู้รับ"));
    assert.equal(receiverCheck?.passed, false);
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
