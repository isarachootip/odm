import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildActiveCategoryBranchWhere,
  buildActiveProductBranchWhere,
  resolveEffectiveCategoryActive,
  resolveEffectiveProductActive,
} from "./branch-catalog-visibility.ts";

describe("chatbot branch catalog visibility", () => {
  it("resolves effective category active with master priority", () => {
    assert.equal(
      resolveEffectiveCategoryActive({ masterIsActive: false, branchOverrideIsActive: true }),
      false
    );
    assert.equal(
      resolveEffectiveCategoryActive({ masterIsActive: true, branchOverrideIsActive: null }),
      true
    );
    assert.equal(
      resolveEffectiveCategoryActive({ masterIsActive: true, branchOverrideIsActive: false }),
      false
    );
  });

  it("enforces category cascade on product availability", () => {
    assert.equal(
      resolveEffectiveProductActive({
        productMasterIsActive: true,
        productBranchOverrideIsActive: true,
        categoryMasterIsActive: true,
        categoryBranchOverrideIsActive: false,
      }),
      false
    );
    assert.equal(
      resolveEffectiveProductActive({
        productMasterIsActive: true,
        productBranchOverrideIsActive: null,
        categoryMasterIsActive: true,
        categoryBranchOverrideIsActive: null,
      }),
      true
    );
  });

  it("builds active category where clause excluding branch-disabled records", () => {
    assert.deepEqual(buildActiveCategoryBranchWhere("br_odm"), {
      isActive: true,
      branchConfigs: {
        none: { branchId: "br_odm", isActive: false },
      },
    });
  });

  it("builds active product where clause enforcing both product and category branch visibility", () => {
    assert.deepEqual(buildActiveProductBranchWhere("br_odm"), {
      isActive: true,
      branchConfigs: {
        none: { branchId: "br_odm", isActive: false },
      },
      OR: [
        { categoryId: null },
        {
          Category: {
            isActive: true,
            branchConfigs: {
              none: { branchId: "br_odm", isActive: false },
            },
          },
        },
      ],
    });
  });
});
