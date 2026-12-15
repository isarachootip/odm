import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_BUSY_MESSAGE,
  evaluateShopOrderAvailability,
  getBangkokMinutes,
  parseTimeToMinutes,
} from "./shop-availability.ts";

describe("chatbot shop-availability", () => {
  it("parses 24-hour times and rejects invalid formats", () => {
    assert.equal(parseTimeToMinutes("09:00"), 540);
    assert.equal(parseTimeToMinutes("20:30"), 1230);
    assert.equal(parseTimeToMinutes("99:00"), null);
  });

  it("computes Asia/Bangkok minutes accurately", () => {
    assert.equal(getBangkokMinutes(new Date("2026-12-15T02:00:00.000Z")), 540);
  });

  it("blocks outside opening hours and in busy mode", () => {
    const cfg = {
      isScheduleEnabled: true,
      openTime: "09:00",
      closeTime: "20:00",
      isBusyMode: false,
      busyMessage: null,
    };

    assert.equal(
      evaluateShopOrderAvailability(cfg, new Date("2026-12-15T01:30:00.000Z")).reason,
      "NOT_OPEN_YET"
    );
    assert.equal(
      evaluateShopOrderAvailability(cfg, new Date("2026-12-15T13:05:00.000Z")).reason,
      "CLOSED"
    );
    assert.equal(
      evaluateShopOrderAvailability(cfg, new Date("2026-12-15T05:00:00.000Z")).canOrder,
      true
    );

    const busy = evaluateShopOrderAvailability(
      { ...cfg, isBusyMode: true },
      new Date("2026-12-15T05:00:00.000Z")
    );
    assert.equal(busy.canOrder, false);
    assert.equal(busy.reason, "BUSY");
    assert.equal(busy.message, DEFAULT_BUSY_MESSAGE);
  });
});
