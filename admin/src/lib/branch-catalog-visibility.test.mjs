import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canToggleBranchCatalog,
  countDisabledBranches,
  parseBranchOverridesInput,
  resolveAdminScopedBranchId,
  resolveEffectiveCategoryActive,
  resolveEffectiveProductActive,
} from "./branch-catalog-visibility.ts";

describe("resolveEffectiveCategoryActive", () => {
  it("returns false when master isActive is false even if branch override is true", () => {
    assert.equal(
      resolveEffectiveCategoryActive({
        masterIsActive: false,
        branchOverrideIsActive: true,
      }),
      false
    );
  });

  it("defaults to true when master is true and no branch override exists", () => {
    assert.equal(
      resolveEffectiveCategoryActive({
        masterIsActive: true,
        branchOverrideIsActive: null,
      }),
      true
    );
  });

  it("respects branch override false when master is true", () => {
    assert.equal(
      resolveEffectiveCategoryActive({
        masterIsActive: true,
        branchOverrideIsActive: false,
      }),
      false
    );
  });
});

describe("resolveEffectiveProductActive", () => {
  it("hides product when category is disabled in this branch (category cascade)", () => {
    assert.equal(
      resolveEffectiveProductActive({
        productMasterIsActive: true,
        productBranchOverrideIsActive: true,
        categoryMasterIsActive: true,
        categoryBranchOverrideIsActive: false,
      }),
      false
    );
  });

  it("hides product when category master is disabled", () => {
    assert.equal(
      resolveEffectiveProductActive({
        productMasterIsActive: true,
        productBranchOverrideIsActive: true,
        categoryMasterIsActive: false,
        categoryBranchOverrideIsActive: true,
      }),
      false
    );
  });

  it("hides product when product master is disabled", () => {
    assert.equal(
      resolveEffectiveProductActive({
        productMasterIsActive: false,
        productBranchOverrideIsActive: true,
        categoryMasterIsActive: true,
        categoryBranchOverrideIsActive: true,
      }),
      false
    );
  });

  it("hides product when product branch override is false", () => {
    assert.equal(
      resolveEffectiveProductActive({
        productMasterIsActive: true,
        productBranchOverrideIsActive: false,
        categoryMasterIsActive: true,
        categoryBranchOverrideIsActive: null,
      }),
      false
    );
  });

  it("allows uncategorized active product with no override", () => {
    assert.equal(
      resolveEffectiveProductActive({
        productMasterIsActive: true,
        productBranchOverrideIsActive: null,
        categoryMasterIsActive: null,
        categoryBranchOverrideIsActive: null,
      }),
      true
    );
  });
});

describe("canToggleBranchCatalog (RBAC)", () => {
  it("allows ADMIN for any non-empty branchId", () => {
    assert.equal(canToggleBranchCatalog({ role: "ADMIN", branchId: null }, "br_1"), true);
    assert.equal(canToggleBranchCatalog({ role: "ADMIN", branchId: null }, ""), false);
  });

  it("allows STAFF and SUPERVISOR only for their own assigned branchId", () => {
    assert.equal(canToggleBranchCatalog({ role: "STAFF", branchId: "br_a" }, "br_a"), true);
    assert.equal(canToggleBranchCatalog({ role: "SUPERVISOR", branchId: "br_a" }, "br_a"), true);
    assert.equal(canToggleBranchCatalog({ role: "STAFF", branchId: "br_a" }, "br_b"), false);
    assert.equal(canToggleBranchCatalog({ role: "STAFF", branchId: null }, "br_a"), false);
  });

  it("denies CUSTOMER and unauthenticated users", () => {
    assert.equal(canToggleBranchCatalog({ role: "CUSTOMER", branchId: "br_a" }, "br_a"), false);
    assert.equal(canToggleBranchCatalog(null, "br_a"), false);
  });
});

describe("resolveAdminScopedBranchId", () => {
  it("lets ADMIN select ALL (null) or a specific branch", () => {
    assert.equal(resolveAdminScopedBranchId({ role: "ADMIN", branchId: null }, "ALL"), null);
    assert.equal(resolveAdminScopedBranchId({ role: "ADMIN", branchId: null }, "br_2"), "br_2");
  });

  it("locks STAFF/SUPERVISOR to their own branchId regardless of query param", () => {
    assert.equal(resolveAdminScopedBranchId({ role: "STAFF", branchId: "br_1" }, "br_2"), "br_1");
    assert.equal(resolveAdminScopedBranchId({ role: "SUPERVISOR", branchId: "br_1" }, "ALL"), "br_1");
    assert.equal(resolveAdminScopedBranchId({ role: "STAFF", branchId: null }, "br_2"), null);
  });
});

describe("parseBranchOverridesInput & countDisabledBranches", () => {
  it("parses valid JSON array of branch overrides and rejects invalid entries", () => {
    const parsed = parseBranchOverridesInput(
      JSON.stringify([
        { branchId: "br_1", isActive: true },
        { branchId: "br_2", isActive: false },
      ])
    );
    assert.deepEqual(parsed, [
      { branchId: "br_1", isActive: true },
      { branchId: "br_2", isActive: false },
    ]);
    assert.equal(countDisabledBranches(parsed), 1);
  });

  it("throws on malformed JSON or invalid item shapes", () => {
    assert.throws(() => parseBranchOverridesInput("{bad"), /Invalid branch overrides/);
    assert.throws(
      () => parseBranchOverridesInput(JSON.stringify([{ branchId: "", isActive: true }])),
      /Invalid branch override/
    );
    assert.throws(
      () => parseBranchOverridesInput(JSON.stringify([{ branchId: "br_1", isActive: "yes" }])),
      /Invalid branch override/
    );
  });
});
