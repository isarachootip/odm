import { prisma } from "./db";
import { ensureCatalogBranchSchema } from "./ensure-schema";
import { resolveEffectiveProductActive } from "./branch-catalog-visibility";

export async function resolveBranchIdByCode(branchCode?: string | null): Promise<string | null> {
  const normalized = branchCode?.trim().toUpperCase();
  if (!normalized) return null;

  const branch = await prisma.branch.findUnique({
    where: { code: normalized },
    select: { id: true },
  });
  return branch?.id ?? null;
}

export async function getProductBranchAvailability(
  productId: string,
  branchId: string | null
): Promise<{ exists: boolean; available: boolean; productName?: string }> {
  await ensureCatalogBranchSchema();

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      name: true,
      isActive: true,
      branchConfigs: branchId
        ? { where: { branchId }, select: { isActive: true } }
        : false,
      Category: {
        select: {
          isActive: true,
          branchConfigs: branchId
            ? { where: { branchId }, select: { isActive: true } }
            : false,
        },
      },
    },
  });

  if (!product) {
    return { exists: false, available: false };
  }

  const productBranchOverride =
    branchId && Array.isArray(product.branchConfigs)
      ? product.branchConfigs[0]?.isActive ?? null
      : null;

  const categoryBranchOverride =
    branchId && product.Category && Array.isArray(product.Category.branchConfigs)
      ? product.Category.branchConfigs[0]?.isActive ?? null
      : null;

  const available = resolveEffectiveProductActive({
    productMasterIsActive: product.isActive,
    productBranchOverrideIsActive: productBranchOverride,
    categoryMasterIsActive: product.Category ? product.Category.isActive : null,
    categoryBranchOverrideIsActive: categoryBranchOverride,
  });

  return {
    exists: true,
    available,
    productName: product.name,
  };
}

export async function checkProductAvailabilityByBranchCode(
  productId: string,
  branchCode?: string | null
): Promise<{ exists: boolean; available: boolean; productName?: string }> {
  const branchId = await resolveBranchIdByCode(branchCode);
  return getProductBranchAvailability(productId, branchId);
}
