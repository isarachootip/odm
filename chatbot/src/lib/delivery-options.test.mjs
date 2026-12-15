import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildDeliveryOptionsHint,
  buildDeliveryQuickReplyItems,
  pickBranchShopConfig,
} from "./delivery-options.ts";

describe("pickBranchShopConfig", () => {
  const globalCfg = { id: "g1", branchId: null, isDineInEnabled: true };
  const hqCfg = { id: "hq1", branchId: "branch_hq", isDineInEnabled: false };

  it("prefers exact branch match over global", () => {
    assert.equal(pickBranchShopConfig([globalCfg, hqCfg], "branch_hq")?.id, "hq1");
  });

  it("falls back to default HQ branch before global when branch has no override", () => {
    assert.equal(pickBranchShopConfig([globalCfg, hqCfg], "branch_bkm", "branch_hq")?.id, "hq1");
  });

  it("falls back to global when no fallback branch override exists", () => {
    assert.equal(pickBranchShopConfig([globalCfg, hqCfg], "branch_bkm")?.id, "g1");
  });

  it("returns null if no configs exist", () => {
    assert.equal(pickBranchShopConfig([], "branch_hq"), null);
  });
});

describe("buildDeliveryQuickReplyItems", () => {
  it("omits dine-in when isDineInEnabled is false", () => {
    const items = buildDeliveryQuickReplyItems({
      isDineInEnabled: false,
      isTakeawayEnabled: true,
      isDeliveryEnabled: true,
    });
    const texts = items.map((item) => item.action.text);
    assert.deepEqual(texts, ["รับเอง", "Takehome", "จัดส่ง"]);
  });

  it("always omits dine-in while dine-in is temporarily disabled even if config flag is true", () => {
    const items = buildDeliveryQuickReplyItems({
      isDineInEnabled: true,
      isTakeawayEnabled: false,
      isDeliveryEnabled: true,
    });
    const texts = items.map((item) => item.action.text);
    assert.deepEqual(texts, ["รับเอง", "จัดส่ง"]);
  });

  it("defaults safely when config is null", () => {
    const items = buildDeliveryQuickReplyItems(null);
    const texts = items.map((item) => item.action.text);
    assert.deepEqual(texts, ["รับเอง", "Takehome", "จัดส่ง"]);
  });
});

describe("buildDeliveryOptionsHint", () => {
  it("does not mention ทานที่ร้าน when dine-in is disabled", () => {
    const hint = buildDeliveryOptionsHint({
      isDineInEnabled: false,
      isTakeawayEnabled: true,
      isDeliveryEnabled: true,
    });
    assert.equal(hint.includes("ทานที่ร้าน"), false);
    assert.equal(hint.includes("รับเอง"), true);
    assert.equal(hint.includes("Takehome"), true);
    assert.equal(hint.includes("จัดส่ง"), true);
  });

  it("omits ทานที่ร้าน and keeps รับเอง even when isDineInEnabled is true", () => {
    const hint = buildDeliveryOptionsHint({
      isDineInEnabled: true,
      isTakeawayEnabled: true,
      isDeliveryEnabled: false,
    });
    assert.equal(hint.includes("ทานที่ร้าน"), false);
    assert.equal(hint.includes("รับเอง"), true);
    assert.equal(hint.includes("จัดส่ง"), false);
  });
});
