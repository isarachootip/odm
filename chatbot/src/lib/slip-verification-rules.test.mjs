import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { evaluateSlipReading as evalChatbot } from "./slip-verification-rules.ts";
import { evaluateSlipReading as evalAdmin } from "../../../admin/src/lib/slip-verification-rules.ts";

describe("chatbot slip verification rules parity with admin", () => {
  const baseContext = {
    orderTotal: 150,
    expectedReceiverName: "นาย อิศระ ชูทิพย์",
    expectedPromptpayNumber: "081-234-5678",
    expectedAccountNumber: "123-4-56789-0",
    orderCreatedAt: new Date("2026-12-13T10:00:00+07:00"),
    isPreorder: false,
    slipTimeLimitMinutes: 30,
    slipPreorderTimeLimitMinutes: 360,
    orderTimeSkewMinutes: 5,
    futureSkewMinutes: 5,
    isDuplicateRef: false,
    isDuplicateImage: false,
    now: new Date("2026-12-13T10:05:00+07:00"),
  };

  const scenarios = [
    {
      name: "valid SlipOK transfer",
      extracted: {
        isSlip: true,
        amount: 150,
        date: "2026-12-13",
        time: "10:02",
        bank: "SCB",
        sender: "ลูกค้า ทดสอบ",
        receiver: "นาย อิศระ ชูทิพย์",
        receiverAccount: "xxx-xxx-5678",
        transRef: "REF-100",
        confidence: "high",
        provider: "SLIPOK",
        readFailed: false,
      },
      ctx: baseContext,
      expectedStatus: "APPROVED",
    },
    {
      name: "non-slip image",
      extracted: {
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
      },
      ctx: baseContext,
      expectedStatus: "MISMATCH",
    },
    {
      name: "Gemini API failure fail-closed",
      extracted: {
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
        rawError: "AI error",
      },
      ctx: baseContext,
      expectedStatus: "MANUAL_REVIEW",
    },
    {
      name: "amount mismatch by 2 baht (strict)",
      extracted: {
        isSlip: true,
        amount: 148,
        date: "2026-12-13",
        time: "10:02",
        bank: "KBank",
        sender: "ลูกค้า",
        receiver: "อิศระ ชูทิพย์",
        receiverAccount: "xxx-xxx-5678",
        transRef: "REF-101",
        confidence: "high",
        provider: "GEMINI_VISION",
        readFailed: false,
      },
      ctx: baseContext,
      expectedStatus: "MISMATCH",
    },
    {
      name: "transfer 8 minutes before order creation",
      extracted: {
        isSlip: true,
        amount: 150,
        date: "2026-12-13",
        time: "09:52",
        bank: "KBank",
        sender: "ลูกค้า",
        receiver: "อิศระ ชูทิพย์",
        receiverAccount: "xxx-xxx-5678",
        transRef: "REF-102",
        confidence: "high",
        provider: "GEMINI_VISION",
        readFailed: false,
      },
      ctx: baseContext,
      expectedStatus: "MANUAL_REVIEW",
    },
    {
      name: "duplicate image hash",
      extracted: {
        isSlip: true,
        amount: 150,
        date: "2026-12-13",
        time: "10:02",
        bank: "KBank",
        sender: "ลูกค้า",
        receiver: "อิศระ ชูทิพย์",
        receiverAccount: "xxx-xxx-5678",
        transRef: null,
        confidence: "high",
        provider: "GEMINI_VISION",
        readFailed: false,
      },
      ctx: { ...baseContext, isDuplicateImage: true },
      expectedStatus: "MISMATCH",
    },
  ];

  for (const s of scenarios) {
    it(`matches admin outcome for: ${s.name}`, () => {
      const chatbotRes = evalChatbot(s.extracted, s.ctx);
      const adminRes = evalAdmin(s.extracted, s.ctx);
      assert.equal(chatbotRes.status, s.expectedStatus);
      assert.deepEqual(chatbotRes, adminRes);
    });
  }
});
