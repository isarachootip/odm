import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatBangkokDateKey,
  formatThaiDisplayDate,
  isOrderOnDate,
  resolveEffectiveOrderDate,
} from "./order-date-filter.ts";

describe("formatBangkokDateKey", () => {
  it("formats dates in Asia/Bangkok (UTC+7) across UTC midnight boundaries", () => {
    // 2026-12-14 17:05:00 UTC = 2026-12-15 00:05:00 Asia/Bangkok
    assert.equal(formatBangkokDateKey("2026-12-14T17:05:00.000Z"), "2026-12-15");

    // 2026-12-14 16:59:59 UTC = 2026-12-14 23:59:59 Asia/Bangkok
    assert.equal(formatBangkokDateKey("2026-12-14T16:59:59.000Z"), "2026-12-14");
  });

  it("supports Date instances", () => {
    assert.equal(
      formatBangkokDateKey(new Date("2026-12-15T05:00:00.000Z")),
      "2026-12-15"
    );
  });
});

describe("resolveEffectiveOrderDate", () => {
  const fixedNow = new Date("2026-12-15T08:30:00.000Z"); // 2026-12-15 15:30 Bangkok

  it("returns the selected date when a valid YYYY-MM-DD value is provided", () => {
    assert.equal(resolveEffectiveOrderDate("2026-12-10", fixedNow), "2026-12-10");
    assert.equal(resolveEffectiveOrderDate(" 2026-11-01 ", fixedNow), "2026-11-01");
  });

  it("falls back to current Bangkok date when unselected, empty, or invalid", () => {
    assert.equal(resolveEffectiveOrderDate("", fixedNow), "2026-12-15");
    assert.equal(resolveEffectiveOrderDate("   ", fixedNow), "2026-12-15");
    assert.equal(resolveEffectiveOrderDate(null, fixedNow), "2026-12-15");
    assert.equal(resolveEffectiveOrderDate(undefined, fixedNow), "2026-12-15");
    assert.equal(resolveEffectiveOrderDate("invalid-date", fixedNow), "2026-12-15");
    assert.equal(resolveEffectiveOrderDate("2026-02-30", fixedNow), "2026-12-15");
  });
});

describe("isOrderOnDate", () => {
  const fixedNow = new Date("2026-12-15T08:30:00.000Z"); // 2026-12-15 Bangkok

  it("matches only orders on the exact selected day (not previous 15 days)", () => {
    assert.equal(isOrderOnDate("2026-12-10T03:00:00.000Z", "2026-12-10", fixedNow), true);
    assert.equal(isOrderOnDate("2026-12-09T03:00:00.000Z", "2026-12-10", fixedNow), false);
    assert.equal(isOrderOnDate("2026-12-11T03:00:00.000Z", "2026-12-10", fixedNow), false);
  });

  it("matches only orders on the current day when no date is selected", () => {
    // 2026-12-14 17:10 UTC = 2026-12-15 00:10 Bangkok -> today
    assert.equal(isOrderOnDate("2026-12-14T17:10:00.000Z", "", fixedNow), true);
    // 2026-12-14 16:50 UTC = 2026-12-14 23:50 Bangkok -> yesterday
    assert.equal(isOrderOnDate("2026-12-14T16:50:00.000Z", "", fixedNow), false);
    // 3 days ago -> excluded
    assert.equal(isOrderOnDate("2026-12-12T05:00:00.000Z", null, fixedNow), false);
  });

  it("returns false for invalid order timestamps", () => {
    assert.equal(isOrderOnDate("not-a-date", "2026-12-15", fixedNow), false);
  });
});

describe("formatThaiDisplayDate", () => {
  it("formats YYYY-MM-DD into Thai Buddhist era short date without day shift", () => {
    const formatted = formatThaiDisplayDate("2026-12-15");
    assert.match(formatted, /15/);
    assert.match(formatted, /2569/);
  });
});
