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
 * 2. Default HQ branch config (`branchCode = DEFAULT_BRANCH_CODE || "HQ"`)
 * 3. Global default (`branchId = null`)
 * 4. First available config row (legacy fallback)
 */
async function resolveDefaultHqBranchId(): Promise<string | null> {
  const defaultCode = process.env.DEFAULT_BRANCH_CODE?.trim().toUpperCase() || "HQ";
  const hqBranch = await prisma.branch.findUnique({
    where: { code: defaultCode },
    select: { id: true },
  });
  return hqBranch?.id ?? null;
}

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

  const [hqBranchId, allConfigs] = await Promise.all([
    resolveDefaultHqBranchId(),
    prisma.shopConfig.findMany({
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return pickBranchShopConfig(allConfigs, targetBranchId ?? hqBranchId, hqBranchId);
}
