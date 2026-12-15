import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  filterAndSortCustomers,
  formatCustomerRegisteredDate,
  sortCustomersByNewestFirst,
} from "./customer-list-helpers.ts";

describe("sortCustomersByNewestFirst", () => {
  it("orders customers from newest createdAt to oldest without mutating input", () => {
    const input = [
      { id: "c1", createdAt: "2026-12-10T08:00:00.000Z" },
      { id: "c3", createdAt: "2026-12-15T10:30:00.000Z" },
      { id: "c2", createdAt: "2026-12-14T23:59:59.000Z" },
    ];

    const sorted = sortCustomersByNewestFirst(input);

    assert.deepEqual(
      sorted.map((item) => item.id),
      ["c3", "c2", "c1"]
    );
    assert.deepEqual(
      input.map((item) => item.id),
      ["c1", "c3", "c2"]
    );
  });

  it("supports Date instances and uses id descending as deterministic tie-breaker", () => {
    const sameTime = "2026-12-15T05:00:00.000Z";
    const sorted = sortCustomersByNewestFirst([
      { id: "cust_01", createdAt: new Date(sameTime) },
      { id: "cust_03", createdAt: sameTime },
      { id: "cust_02", createdAt: new Date(sameTime) },
    ]);

    assert.deepEqual(
      sorted.map((item) => item.id),
      ["cust_03", "cust_02", "cust_01"]
    );
  });

  it("places invalid or missing createdAt values after valid timestamps", () => {
    const sorted = sortCustomersByNewestFirst([
      { id: "c_missing", createdAt: null },
      { id: "c_old", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "c_invalid", createdAt: "not-a-date" },
      { id: "c_new", createdAt: "2026-12-15T01:00:00.000Z" },
    ]);

    assert.deepEqual(
      sorted.map((item) => item.id),
      ["c_new", "c_old", "c_missing", "c_invalid"]
    );
  });
});

describe("filterAndSortCustomers", () => {
  const sample = [
    {
      id: "c1",
      nickname: "สมชาย",
      phone: "0811111111",
      department: "ซอย 1",
      createdAt: "2026-12-01T02:00:00.000Z",
    },
    {
      id: "c2",
      nickname: "Somchai Jr",
      phone: "0822222222",
      department: "ซอย 2",
      createdAt: "2026-12-15T09:00:00.000Z",
    },
    {
      id: "c3",
      nickname: "nicknon",
      phone: null,
      department: "ซอย 1",
      createdAt: "2026-12-14T18:00:00.000Z",
    },
  ];

  it("filters by nickname, phone, or department while keeping newest first", () => {
    const byDepartment = filterAndSortCustomers(sample, "ซอย 1");
    assert.deepEqual(
      byDepartment.map((item) => item.id),
      ["c3", "c1"]
    );

    const byName = filterAndSortCustomers(sample, "somchai");
    assert.deepEqual(
      byName.map((item) => item.id),
      ["c2"]
    );

    const byPhone = filterAndSortCustomers(sample, "081111");
    assert.deepEqual(
      byPhone.map((item) => item.id),
      ["c1"]
    );
  });

  it("returns all customers sorted newest-first when search term is blank", () => {
    const all = filterAndSortCustomers(sample, "   ");
    assert.deepEqual(
      all.map((item) => item.id),
      ["c2", "c3", "c1"]
    );
  });
});

describe("formatCustomerRegisteredDate", () => {
  it("formats UTC timestamps into Asia/Bangkok Thai date and 24-hour time", () => {
    // 2026-12-14 17:05:00 UTC = 2026-12-15 00:05 Asia/Bangkok
    const formatted = formatCustomerRegisteredDate("2026-12-14T17:05:00.000Z");
    assert.match(formatted.dateLabel, /15/);
    assert.match(formatted.dateLabel, /2569/);
    assert.equal(formatted.timeLabel, "00:05 น.");
  });

  it("returns safe fallback labels for missing or invalid dates", () => {
    assert.deepEqual(formatCustomerRegisteredDate(null), {
      dateLabel: "-",
      timeLabel: "",
    });
    assert.deepEqual(formatCustomerRegisteredDate("invalid"), {
      dateLabel: "-",
      timeLabel: "",
    });
  });
});
