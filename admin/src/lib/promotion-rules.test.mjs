import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  filterActivePromotions,
  getPromotionStatus,
  resolvePublicUrl,
  validatePromotionInput,
} from "./promotion-rules.ts";

describe("promotion-rules", () => {
  it("validates valid promotion input and applies defaults", () => {
    const result = validatePromotionInput({
      title: "  โปรโมชัน 1 แถม 1  ",
      imageUrl: "/api/uploads/promotions/promo1.jpg",
      badgeText: "HOT DEAL",
      actionLabel: "",
      actionUrl: "/products",
      sortOrder: "2",
    });

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.title, "โปรโมชัน 1 แถม 1");
      assert.equal(result.data.actionLabel, "คลิก");
      assert.equal(result.data.sortOrder, 2);
      assert.equal(result.data.isActive, true);
      assert.equal(result.data.startDate, null);
      assert.equal(result.data.endDate, null);
    }
  });

  it("rejects missing title, missing imageUrl, or invalid date range", () => {
    assert.equal(validatePromotionInput({ title: "", imageUrl: "/a.jpg" }).ok, false);
    assert.equal(validatePromotionInput({ title: "Sale", imageUrl: "" }).ok, false);

    const badRange = validatePromotionInput({
      title: "Sale",
      imageUrl: "/a.jpg",
      startDate: "2026-12-20T00:00:00.000Z",
      endDate: "2026-12-10T00:00:00.000Z",
    });
    assert.equal(badRange.ok, false);
  });

  it("computes ACTIVE, SCHEDULED, EXPIRED, and INACTIVE statuses accurately", () => {
    const now = new Date("2026-12-15T12:00:00.000Z");

    assert.equal(
      getPromotionStatus({ isActive: false, startDate: null, endDate: null }, now),
      "INACTIVE"
    );
    assert.equal(
      getPromotionStatus(
        { isActive: true, startDate: new Date("2026-12-16T00:00:00.000Z"), endDate: null },
        now
      ),
      "SCHEDULED"
    );
    assert.equal(
      getPromotionStatus(
        { isActive: true, startDate: null, endDate: new Date("2026-12-14T23:59:59.000Z") },
        now
      ),
      "EXPIRED"
    );
    assert.equal(
      getPromotionStatus(
        {
          isActive: true,
          startDate: new Date("2026-12-10T00:00:00.000Z"),
          endDate: new Date("2026-12-20T23:59:59.000Z"),
        },
        now
      ),
      "ACTIVE"
    );
  });

  it("filters only active promotions sorted by sortOrder ascending", () => {
    const now = new Date("2026-12-15T12:00:00.000Z");
    const items = [
      { id: "b", isActive: true, startDate: null, endDate: null, sortOrder: 2 },
      { id: "expired", isActive: true, startDate: null, endDate: new Date("2026-12-01T00:00:00.000Z"), sortOrder: 0 },
      { id: "a", isActive: true, startDate: null, endDate: null, sortOrder: 1 },
      { id: "off", isActive: false, startDate: null, endDate: null, sortOrder: 0 },
    ];

    const active = filterActivePromotions(items, now);
    assert.deepEqual(
      active.map((p) => p.id),
      ["a", "b"]
    );
  });

  it("resolves relative paths against baseUrl and keeps absolute URLs", () => {
    assert.equal(
      resolvePublicUrl("/api/uploads/promotions/a.jpg", "https://shop.example.com/"),
      "https://shop.example.com/api/uploads/promotions/a.jpg"
    );
    assert.equal(
      resolvePublicUrl("https://cdn.example.com/p.png", "https://shop.example.com"),
      "https://cdn.example.com/p.png"
    );
    assert.equal(resolvePublicUrl("", "https://shop.example.com"), null);
  });
});
