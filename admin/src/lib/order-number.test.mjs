import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildOrderNumberPrefix,
  computeNextOrderNumber,
  formatBangkokYYMMDD,
  normalizeBranchCode,
} from "./order-number.ts";

describe("normalizeBranchCode", () => {
  it("trims and uppercases valid branch codes", () => {
    assert.equal(normalizeBranchCode("hq"), "HQ");
    assert.equal(normalizeBranchCode(" bkm "), "BKM");
  });

  it("falls back to HQ when empty or nullish", () => {
    assert.equal(normalizeBranchCode(null), "HQ");
    assert.equal(normalizeBranchCode(undefined), "HQ");
    assert.equal(normalizeBranchCode("   "), "HQ");
  });
});

describe("formatBangkokYYMMDD", () => {
  it("formats date in Asia/Bangkok (UTC+7) regardless of UTC day boundary", () => {
    // 2026-12-13 17:30:00 UTC = 2026-12-14 00:30:00 Asia/Bangkok
    const lateUtcDate = new Date("2026-12-13T17:30:00.000Z");
    assert.equal(formatBangkokYYMMDD(lateUtcDate), "261214");

    // 2026-12-13 15:00:00 UTC = 2026-12-13 22:00:00 Asia/Bangkok
    const sameDayDate = new Date("2026-12-13T15:00:00.000Z");
    assert.equal(formatBangkokYYMMDD(sameDayDate), "261213");
  });
});

describe("buildOrderNumberPrefix", () => {
  it("builds UPPERCASE branch + YYMMDD prefix", () => {
    const date = new Date("2026-12-13T15:00:00.000Z");
    assert.equal(buildOrderNumberPrefix("hq", date), "HQ261213");
    assert.equal(buildOrderNumberPrefix("BKM", date), "BKM261213");
  });
});

describe("computeNextOrderNumber", () => {
  const date = new Date("2026-12-13T15:00:00.000Z");

  it("starts at 0001 when no matching orders exist", () => {
    assert.equal(computeNextOrderNumber("hq", [], date), "HQ2612130001");
  });

  it("continues seamlessly after legacy lowercase order numbers", () => {
    const existing = ["hq2612130001", "hq2612130005", "ODM1312260003"];
    assert.equal(computeNextOrderNumber("HQ", existing, date), "HQ2612130006");
  });

  it("picks the true numeric maximum across mixed-case order numbers", () => {
    const existing = ["hq2612130005", "HQ2612130006", "hq2612130004", null, undefined];
    assert.equal(computeNextOrderNumber("hq", existing, date), "HQ2612130007");
  });

  it("ignores orders from other dates, branches, or malformed suffixes", () => {
    const existing = ["HQ2612120099", "BKM2612130050", "HQ261213ABCD", "HQ2612130002"];
    assert.equal(computeNextOrderNumber("HQ", existing, date), "HQ2612130003");
  });
});
