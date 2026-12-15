import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeBranchId,
  parseShopConfigPayload,
  selectEffectiveShopConfig,
} from "./shop-config-normalizer.ts";

describe("normalizeBranchId", () => {
  it("returns null for empty, whitespace, null, or 'global'", () => {
    assert.equal(normalizeBranchId(null), null);
    assert.equal(normalizeBranchId(undefined), null);
    assert.equal(normalizeBranchId(""), null);
    assert.equal(normalizeBranchId("   "), null);
    assert.equal(normalizeBranchId("GLOBAL"), null);
  });

  it("trims valid branch ids", () => {
    assert.equal(normalizeBranchId(" branch_hq_1 "), "branch_hq_1");
  });
});

describe("selectEffectiveShopConfig", () => {
  const globalCfg = { id: "cfg_global", branchId: null, isDineInEnabled: true };
  const hqCfg = { id: "cfg_hq", branchId: "br_hq", isDineInEnabled: false };

  it("returns branch override when present", () => {
    const result = selectEffectiveShopConfig([globalCfg, hqCfg], "br_hq");
    assert.equal(result.config?.id, "cfg_hq");
    assert.equal(result.isCustomOverride, true);
  });

  it("falls back to default branch (HQ) before global when branch has no override", () => {
    const result = selectEffectiveShopConfig([globalCfg, hqCfg], "br_vidwa", "br_hq");
    assert.equal(result.config?.id, "cfg_hq");
    assert.equal(result.isCustomOverride, false);
  });

  it("falls back to global config when neither branch nor fallback branch has override", () => {
    const result = selectEffectiveShopConfig([globalCfg, hqCfg], "br_vidwa");
    assert.equal(result.config?.id, "cfg_global");
    assert.equal(result.isCustomOverride, false);
  });

  it("returns global config when targetBranchId is null", () => {
    const result = selectEffectiveShopConfig([hqCfg, globalCfg], null);
    assert.equal(result.config?.id, "cfg_global");
    assert.equal(result.isCustomOverride, false);
  });

  it("returns null when list is empty", () => {
    const result = selectEffectiveShopConfig([], "br_hq");
    assert.equal(result.config, null);
    assert.equal(result.isCustomOverride, false);
  });
});

describe("parseShopConfigPayload", () => {
  it("normalizes valid payload and branchId", () => {
    const parsed = parseShopConfigPayload({
      branchId: "br_hq",
      isBusyMode: false,
      isDineInEnabled: false,
      isTableBookingEnabled: false,
      isTakeawayEnabled: true,
      packagingFeeType: "PER_ITEM",
      packagingFeeAmount: "10",
      isDeliveryEnabled: true,
      deliveryFeeFlat: "40",
      freeDeliveryThreshold: "500",
    });

    assert.equal(parsed.branchId, "br_hq");
    assert.equal(parsed.data.isDineInEnabled, false);
    assert.equal(parsed.data.packagingFeeType, "PER_ITEM");
    assert.equal(parsed.data.packagingFeeAmount, 10);
    assert.equal(parsed.data.deliveryFeeFlat, 40);
    assert.equal(parsed.data.freeDeliveryThreshold, 500);
  });

  it("throws on invalid payload or negative numeric fees", () => {
    assert.throws(() => parseShopConfigPayload(null), /Invalid payload/);
    assert.throws(
      () => parseShopConfigPayload({ deliveryFeeFlat: -5 }),
      /deliveryFeeFlat/
    );
    assert.throws(
      () => parseShopConfigPayload({ packagingFeeType: "INVALID" }),
      /packagingFeeType/
    );
  });
});
