'use server';

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import {
  getEffectiveShopConfig,
  SerializedShopConfig,
  upsertBranchShopConfig,
} from "@/lib/shop-config-service";
import { parseShopConfigPayload } from "@/lib/shop-config-normalizer";

export async function getShopConfig(branchId?: string | null): Promise<SerializedShopConfig> {
  const result = await getEffectiveShopConfig(
    branchId === undefined
      ? { useStorefrontDefault: true }
      : { branchId }
  );
  return result.config;
}

export async function updateShopConfig(rawInput: unknown): Promise<{ success: boolean }> {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const parsed = parseShopConfigPayload(rawInput);
  await upsertBranchShopConfig(parsed.branchId, parsed.data);

  revalidatePath("/admin/shop-config");
  return { success: true };
}
