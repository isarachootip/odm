import { ShopConfig } from "@prisma/client";
import { prisma } from "./db";
import { ensureFulfillmentSchema } from "./ensure-schema";
import { pickBranchShopConfig } from "./delivery-options";

export interface BranchShopConfigLookup {
  branchId?: string | null;
  branchCode?: string | null;
}

/**
 * Resolves the effective ShopConfig for a branch:
 * 1. Exact branch override (`branchId = targetBranchId`)
 * 2. Global default (`branchId = null`)
 * 3. First available config row (legacy fallback)
 */
export async function getShopConfigForBranch(
  lookup?: BranchShopConfigLookup
): Promise<ShopConfig | null> {
  await ensureFulfillmentSchema();

  let targetBranchId = lookup?.branchId?.trim() || null;

  if (!targetBranchId && lookup?.branchCode) {
    const normalizedCode = lookup.branchCode.trim().toUpperCase();
    if (normalizedCode) {
      const branch = await prisma.branch.findUnique({
        where: { code: normalizedCode },
        select: { id: true },
      });
      targetBranchId = branch?.id ?? null;
    }
  }

  const allConfigs = await prisma.shopConfig.findMany({
    orderBy: { updatedAt: "desc" },
  });

  return pickBranchShopConfig(allConfigs, targetBranchId);
}
