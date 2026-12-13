import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  filterActivePromotions,
  filterPublicPromotions,
  getPromotionStatus,
  partitionPromotionsByHistory,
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

  it("validates campaign landing fields and deduplicates linked SKU items", () => {
    const res = validatePromotionInput({
      title: "โปรพิเศษเฉพาะ 2 เมนูนี้เท่านั้น!",
      imageUrl: "/api/uploads/promotions/poster.jpg",
      bannerTitle: "สั่งอาหารล่วงหน้าผ่าน LINE",
      footerText: "สั่งล่วงหน้า สะดวก รวดเร็ว พร้อมรับทันที!",
      lineOrderUrl: "https://lin.ee/zHNI1PO",
      items: [
        { productId: "sku-1", promoPrice: "30", sortOrder: 0 },
        { productId: "sku-2", promoPrice: 30, sortOrder: 1 },
        { productId: "sku-1", promoPrice: 25, sortOrder: 2 },
      ],
    });

    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.data.bannerTitle, "สั่งอาหารล่วงหน้าผ่าน LINE");
      assert.equal(res.data.footerText, "สั่งล่วงหน้า สะดวก รวดเร็ว พร้อมรับทันที!");
      assert.equal(res.data.items.length, 2);
      assert.equal(res.data.items[0].productId, "sku-1");
      assert.equal(res.data.items[0].promoPrice, 30);
      assert.equal(res.data.items[1].productId, "sku-2");
    }

    const badSku = validatePromotionInput({
      title: "โปรเด็ด",
      imageUrl: "/a.jpg",
      items: [{ productId: "sku-1", promoPrice: -5 }],
    });
    assert.equal(badSku.ok, false);
  });

  it("includes both ACTIVE and SCHEDULED campaigns in filterPublicPromotions (ACTIVE first)", () => {
    const now = new Date("2026-12-13T12:00:00.000Z");
    const list = [
      { id: "sched", isActive: true, startDate: new Date("2026-12-14T00:00:00.000Z"), endDate: null, sortOrder: 0 },
      { id: "active", isActive: true, startDate: new Date("2026-12-10T00:00:00.000Z"), endDate: null, sortOrder: 1 },
      { id: "expired", isActive: true, startDate: null, endDate: new Date("2026-12-12T00:00:00.000Z"), sortOrder: 0 },
      { id: "off", isActive: false, startDate: null, endDate: null, sortOrder: 0 },
    ];
    const visible = filterPublicPromotions(list, now);
    assert.deepEqual(
      visible.map((p) => p.id),
      ["active", "sched"]
    );
  });

  it("treats archived promotions as ARCHIVED and excludes them from public listings", () => {
    const now = new Date("2026-12-15T12:00:00.000Z");
    const archived = {
      id: "arch",
      isActive: true,
      archivedAt: new Date("2026-12-14T10:00:00.000Z"),
      startDate: null,
      endDate: null,
      sortOrder: 0,
    };

    assert.equal(getPromotionStatus(archived, now), "ARCHIVED");
    assert.deepEqual(filterActivePromotions([archived], now), []);
    assert.deepEqual(filterPublicPromotions([archived], now), []);
  });

  it("partitions promotions into current (ACTIVE/SCHEDULED) and history (ARCHIVED/EXPIRED/INACTIVE)", () => {
    const now = new Date("2026-12-15T12:00:00.000Z");
    const list = [
      {
        id: "sched",
        isActive: true,
        archivedAt: null,
        startDate: new Date("2026-12-16T00:00:00.000Z"),
        endDate: null,
        sortOrder: 0,
        updatedAt: "2026-12-10T00:00:00.000Z",
      },
      {
        id: "active",
        isActive: true,
        archivedAt: null,
        startDate: new Date("2026-12-10T00:00:00.000Z"),
        endDate: new Date("2026-12-20T00:00:00.000Z"),
        sortOrder: 1,
        updatedAt: "2026-12-11T00:00:00.000Z",
      },
      {
        id: "expired",
        isActive: true,
        archivedAt: null,
        startDate: null,
        endDate: new Date("2026-12-12T00:00:00.000Z"),
        sortOrder: 0,
        updatedAt: "2026-12-12T00:00:00.000Z",
      },
      {
        id: "inactive",
        isActive: false,
        archivedAt: null,
        startDate: null,
        endDate: null,
        sortOrder: 0,
        updatedAt: "2026-12-13T00:00:00.000Z",
      },
      {
        id: "archived",
        isActive: false,
        archivedAt: "2026-12-14T15:00:00.000Z",
        startDate: null,
        endDate: null,
        sortOrder: 0,
        updatedAt: "2026-12-14T15:00:00.000Z",
      },
    ];

    const { current, history } = partitionPromotionsByHistory(list, now);
    assert.deepEqual(
      current.map((p) => p.id),
      ["active", "sched"]
    );
    assert.deepEqual(
      history.map((p) => p.id),
      ["archived", "inactive", "expired"]
    );
  });
});
