import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_BUSY_MESSAGE,
  evaluateShopOrderAvailability,
  getBangkokMinutes,
  parseTimeToMinutes,
} from "./shop-availability.ts";

describe("parseTimeToMinutes", () => {
  it("parses valid 24-hour HH:MM values", () => {
    assert.equal(parseTimeToMinutes("00:00"), 0);
    assert.equal(parseTimeToMinutes("09:30"), 570);
    assert.equal(parseTimeToMinutes("20:00"), 1200);
    assert.equal(parseTimeToMinutes("23:59"), 1439);
  });

  it("returns null for invalid or empty values", () => {
    assert.equal(parseTimeToMinutes(null), null);
    assert.equal(parseTimeToMinutes(""), null);
    assert.equal(parseTimeToMinutes("24:00"), null);
    assert.equal(parseTimeToMinutes("12:60"), null);
    assert.equal(parseTimeToMinutes("09:00 AM"), null);
  });
});

describe("getBangkokMinutes", () => {
  it("converts UTC timestamp to Asia/Bangkok (UTC+7) minutes", () => {
    // 02:30 UTC = 09:30 Asia/Bangkok
    const utcDate = new Date("2026-12-15T02:30:00.000Z");
    assert.equal(getBangkokMinutes(utcDate), 9 * 60 + 30);

    // 17:15 UTC = 00:15 next day Asia/Bangkok
    const midnightCross = new Date("2026-12-15T17:15:00.000Z");
    assert.equal(getBangkokMinutes(midnightCross), 15);
  });
});

describe("evaluateShopOrderAvailability", () => {
  const baseConfig = {
    isBusyMode: false,
    busyMessage: "พักเตาสักครู่ครับ",
    isScheduleEnabled: true,
    openTime: "09:00",
    closeTime: "20:00",
  };

  it("allows ordering when within opening hours and not busy", () => {
    // 14:00 Bangkok = 07:00 UTC
    const result = evaluateShopOrderAvailability(
      baseConfig,
      new Date("2026-12-15T07:00:00.000Z")
    );
    assert.equal(result.canOrder, true);
    assert.equal(result.reason, "OPEN");
    assert.equal(result.message, null);
  });

  it("blocks ordering before opening time (NOT_OPEN_YET)", () => {
    // 08:59 Bangkok = 01:59 UTC
    const result = evaluateShopOrderAvailability(
      baseConfig,
      new Date("2026-12-15T01:59:00.000Z")
    );
    assert.equal(result.canOrder, false);
    assert.equal(result.reason, "NOT_OPEN_YET");
    assert.ok(result.message?.includes("09:00"));
  });

  it("blocks ordering at or after closing time (CLOSED)", () => {
    // 20:00 Bangkok = 13:00 UTC
    const result = evaluateShopOrderAvailability(
      baseConfig,
      new Date("2026-12-15T13:00:00.000Z")
    );
    assert.equal(result.canOrder, false);
    assert.equal(result.reason, "CLOSED");
    assert.ok(result.message?.includes("09:00 - 20:00"));
  });

  it("blocks ordering when busy mode is active during open hours", () => {
    // 12:00 Bangkok = 05:00 UTC
    const result = evaluateShopOrderAvailability(
      { ...baseConfig, isBusyMode: true },
      new Date("2026-12-15T05:00:00.000Z")
    );
    assert.equal(result.canOrder, false);
    assert.equal(result.reason, "BUSY");
    assert.equal(result.message, "พักเตาสักครู่ครับ");
  });

  it("uses default busy message when custom message is empty", () => {
    const result = evaluateShopOrderAvailability(
      { isBusyMode: true, busyMessage: "   ", isScheduleEnabled: false },
      new Date("2026-12-15T05:00:00.000Z")
    );
    assert.equal(result.canOrder, false);
    assert.equal(result.reason, "BUSY");
    assert.equal(result.message, DEFAULT_BUSY_MESSAGE);
  });

  it("supports overnight schedules (e.g. 18:00 - 02:00)", () => {
    const overnight = {
      isBusyMode: false,
      isScheduleEnabled: true,
      openTime: "18:00",
      closeTime: "02:00",
    };

    // 23:30 Bangkok (16:30 UTC) -> OPEN
    assert.equal(
      evaluateShopOrderAvailability(overnight, new Date("2026-12-15T16:30:00.000Z")).canOrder,
      true
    );
    // 01:30 Bangkok (18:30 UTC) -> OPEN
    assert.equal(
      evaluateShopOrderAvailability(overnight, new Date("2026-12-15T18:30:00.000Z")).canOrder,
      true
    );
    // 10:00 Bangkok (03:00 UTC) -> CLOSED
    const closed = evaluateShopOrderAvailability(overnight, new Date("2026-12-15T03:00:00.000Z"));
    assert.equal(closed.canOrder, false);
    assert.equal(closed.reason, "CLOSED");
  });

  it("allows ordering when schedule is disabled and busy mode is off", () => {
    const result = evaluateShopOrderAvailability(
      { ...baseConfig, isScheduleEnabled: false },
      new Date("2026-12-15T16:00:00.000Z")
    );
    assert.equal(result.canOrder, true);
  });
});
