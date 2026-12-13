import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  evaluateReceiverMatch,
  matchReceiverAccount,
  matchReceiverName,
  normalizeAccountName,
} from "./slip-receiver-matcher.ts";

describe("slip receiver matcher", () => {
  it("normalizes Thai and English honorifics and punctuation", () => {
    assert.equal(normalizeAccountName("นาย อิศระ ชูทิพย์"), "อิศระชูทิพย์");
    assert.equal(normalizeAccountName("Mr. Isara  Choothip"), "isarachoothip");
    assert.equal(normalizeAccountName("น.ส. สมหญิง ใจดี"), "สมหญิงใจดี");
  });

  it("matches receiver name accurately and rejects tiny bogus substrings", () => {
    assert.equal(matchReceiverName("นาย อิศระ ชูทิพย์", "อิศระ ชูทิพย์"), true);
    assert.equal(matchReceiverName("อิศระ ชูทิพย์", "นาย อิศระ ชูทิพย์"), true);
    assert.equal(matchReceiverName("อิศ", "นาย อิศระ ชูทิพย์"), true);
    assert.equal(matchReceiverName("ก", "นาย อิศระ ชูทิพย์"), false);
    assert.equal(matchReceiverName("นาย สมชาย ใจดี", "นาย อิศระ ชูทิพย์"), false);
    assert.equal(matchReceiverName(null, "นาย อิศระ ชูทิพย์"), null);
  });

  it("matches full and masked Thai PromptPay phone and bank account numbers", () => {
    const expected = {
      expectedPromptpayNumber: "081-234-5678",
      expectedAccountNumber: "123-4-56789-0",
    };

    assert.equal(matchReceiverAccount("081-234-5678", expected), true);
    assert.equal(matchReceiverAccount("xxx-xxx-5678", expected), true);
    assert.equal(matchReceiverAccount("081-xxx-5678", expected), true);
    assert.equal(matchReceiverAccount("66812345678", expected), true);
    assert.equal(matchReceiverAccount("xxx-x-x6789-x", expected), true);
    assert.equal(matchReceiverAccount("xxx-xxx-9999", expected), false);
    assert.equal(matchReceiverAccount("xxx-x-x1111-x", expected), false);
    assert.equal(matchReceiverAccount(null, expected), null);
  });

  it("applies flexible matching: passes if name OR account matches without contradiction", () => {
    const config = {
      expectedReceiverName: "นาย อิศระ ชูทิพย์",
      expectedPromptpayNumber: "081-234-5678",
      expectedAccountNumber: "123-4-56789-0",
    };

    // Both match
    const both = evaluateReceiverMatch("นาย อิศระ ชูทิพย์", "xxx-xxx-5678", config);
    assert.equal(both.passed, true);

    // Account matches, name unreadable
    const accountOnly = evaluateReceiverMatch(null, "xxx-xxx-5678", config);
    assert.equal(accountOnly.passed, true);

    // Name matches, account unreadable
    const nameOnly = evaluateReceiverMatch("อิศระ ชูทิพย์", null, config);
    assert.equal(nameOnly.passed, true);
  });

  it("fails closed when receiver conflicts, mismatches, or is unreadable on slip", () => {
    const config = {
      expectedReceiverName: "นาย อิศระ ชูทิพย์",
      expectedPromptpayNumber: "081-234-5678",
      expectedAccountNumber: null,
    };

    // Account matches but name explicitly conflicts
    const conflict = evaluateReceiverMatch("นาย สมชาย ใจดี", "xxx-xxx-5678", config);
    assert.equal(conflict.passed, false);

    // Name matches but account explicitly conflicts
    const conflict2 = evaluateReceiverMatch("อิศระ ชูทิพย์", "xxx-xxx-9999", config);
    assert.equal(conflict2.passed, false);

    // Neither readable on slip
    const missingBoth = evaluateReceiverMatch(null, null, config);
    assert.equal(missingBoth.passed, false);

    // Shop config has no receiver configured
    const noConfig = evaluateReceiverMatch("อิศระ ชูทิพย์", "xxx-xxx-5678", {
      expectedReceiverName: null,
      expectedPromptpayNumber: null,
      expectedAccountNumber: null,
    });
    assert.equal(noConfig.passed, false);
  });
});
