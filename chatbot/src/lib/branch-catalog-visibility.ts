import type { Prisma } from "@prisma/client";

export interface CategoryVisibilityInput {
  masterIsActive: boolean;
  branchOverrideIsActive: boolean | null | undefined;
}

export interface ProductVisibilityInput {
  productMasterIsActive: boolean;
  productBranchOverrideIsActive: boolean | null | undefined;
  categoryMasterIsActive: boolean | null | undefined;
  categoryBranchOverrideIsActive: boolean | null | undefined;
}

export function resolveEffectiveCategoryActive(input: CategoryVisibilityInput): boolean {
  if (!input.masterIsActive) {
    return false;
  }
  return input.branchOverrideIsActive ?? true;
}

export function resolveEffectiveProductActive(input: ProductVisibilityInput): boolean {
  if (input.categoryMasterIsActive !== null && input.categoryMasterIsActive !== undefined) {
    const categoryActive = resolveEffectiveCategoryActive({
      masterIsActive: input.categoryMasterIsActive,
      branchOverrideIsActive: input.categoryBranchOverrideIsActive,
    });
    if (!categoryActive) {
      return false;
    }
  }

  if (!input.productMasterIsActive) {
    return false;
  }

  return input.productBranchOverrideIsActive ?? true;
}

export function buildActiveCategoryBranchWhere(branchId: string): Prisma.CategoryWhereInput {
  return {
    isActive: true,
    branchConfigs: {
      none: { branchId, isActive: false },
    },
  };
}

export function buildActiveProductBranchWhere(branchId: string): Prisma.ProductWhereInput {
  return {
    isActive: true,
    branchConfigs: {
      none: { branchId, isActive: false },
    },
    OR: [
      { categoryId: null },
      {
        Category: buildActiveCategoryBranchWhere(branchId),
      },
    ],
  };
}
