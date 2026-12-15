import { ShopConfig } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ensureFulfillmentSchema } from "@/lib/ensure-schema";
import {
  normalizeBranchId,
  selectEffectiveShopConfig,
  ShopConfigUpdateData,
} from "@/lib/shop-config-normalizer";

export interface BranchSummary {
  id: string;
  code: string;
  name: string;
}

export interface SerializedShopConfig extends ShopConfigUpdateData {
  id: string | null;
  branchId: string | null;
}

export interface EffectiveShopConfigResult {
  config: SerializedShopConfig;
  isCustomOverride: boolean;
  resolvedBranchId: string | null;
}

export const DEFAULT_SHOP_CONFIG: SerializedShopConfig = {
  id: null,
  branchId: null,
  isBusyMode: false,
  busyMessage: "ขออภัย ขณะนี้ร้านมีออเดอร์จำนวนมาก ของดรับออเดอร์ออนไลน์ชั่วคราวครับ",
  isScheduleEnabled: false,
  openTime: "08:00",
  closeTime: "17:00",
  logoUrl: null,
  isDineInEnabled: false,
  isTableBookingEnabled: false,
  isTakeawayEnabled: true,
  packagingFeeType: "PER_ORDER",
  packagingFeeAmount: 0,
  freePackagingMinOrder: 0,
  isDeliveryEnabled: true,
  deliveryFeeFlat: 50,
  freeDeliveryThreshold: 1000,
  riderDispatchMode: "INTERNAL_LINE",
  riderLineGroupId: null,
  isPreorderEnabled: true,
  preorderMinDaysAhead: 1,
  preorderMaxDaysAhead: 7,
};

export function serializeShopConfig(record: ShopConfig | null): SerializedShopConfig {
  if (!record) return { ...DEFAULT_SHOP_CONFIG };
  return {
    id: record.id,
    branchId: record.branchId,
    isBusyMode: record.isBusyMode,
    busyMessage: record.busyMessage,
    isScheduleEnabled: record.isScheduleEnabled,
    openTime: record.openTime,
    closeTime: record.closeTime,
    logoUrl: record.logoUrl,
    isDineInEnabled: record.isDineInEnabled,
    isTableBookingEnabled: record.isTableBookingEnabled,
    isTakeawayEnabled: record.isTakeawayEnabled,
    packagingFeeType: (record.packagingFeeType as SerializedShopConfig["packagingFeeType"]) || "PER_ORDER",
    packagingFeeAmount: Number(record.packagingFeeAmount ?? 0),
    freePackagingMinOrder: Number(record.freePackagingMinOrder ?? 0),
    isDeliveryEnabled: record.isDeliveryEnabled,
    deliveryFeeFlat: Number(record.deliveryFeeFlat ?? 50),
    freeDeliveryThreshold: Number(record.freeDeliveryThreshold ?? 1000),
    riderDispatchMode: (record.riderDispatchMode as SerializedShopConfig["riderDispatchMode"]) || "INTERNAL_LINE",
    riderLineGroupId: record.riderLineGroupId,
    isPreorderEnabled: record.isPreorderEnabled,
    preorderMinDaysAhead: record.preorderMinDaysAhead,
    preorderMaxDaysAhead: record.preorderMaxDaysAhead,
  };
}

export async function resolveDefaultStorefrontBranch(): Promise<{
  id: string;
  code: string;
} | null> {
  const preferredCode = process.env.DEFAULT_BRANCH_CODE?.trim().toUpperCase() || "HQ";
  const preferredBranch = await prisma.branch.findUnique({
    where: { code: preferredCode },
    select: { id: true, code: true },
  });
  if (preferredBranch) {
    return preferredBranch;
  }

  return prisma.branch.findFirst({
    orderBy: { createdAt: "asc" },
    select: { id: true, code: true },
  });
}

export async function resolveDefaultStorefrontBranchId(): Promise<string | null> {
  const branch = await resolveDefaultStorefrontBranch();
  return branch?.id ?? null;
}

export async function getEffectiveShopConfig(options?: {
  branchId?: string | null;
  branchCode?: string | null;
  useStorefrontDefault?: boolean;
}): Promise<EffectiveShopConfigResult> {
  await ensureFulfillmentSchema();

  let targetBranchId = normalizeBranchId(options?.branchId);
  const explicitGlobalRequest =
    options?.branchId !== undefined &&
    targetBranchId === null &&
    !options?.branchCode &&
    !options?.useStorefrontDefault;
  const defaultBranchId = explicitGlobalRequest ? null : await resolveDefaultStorefrontBranchId();

  if (!targetBranchId && options?.branchCode) {
    const branch = await prisma.branch.findUnique({
      where: { code: options.branchCode.trim().toUpperCase() },
      select: { id: true },
    });
    targetBranchId = branch?.id ?? null;
  } else if (!targetBranchId && !explicitGlobalRequest) {
    targetBranchId = defaultBranchId;
  }

  const allConfigs = await prisma.shopConfig.findMany({
    orderBy: { updatedAt: "desc" },
  });

  if (allConfigs.length === 0) {
    const created = await prisma.shopConfig.create({
      data: { branchId: defaultBranchId ?? null },
    });
    return {
      config: serializeShopConfig(created),
      isCustomOverride: Boolean(defaultBranchId),
      resolvedBranchId: targetBranchId,
    };
  }

  const { config, isCustomOverride } = selectEffectiveShopConfig(
    allConfigs,
    targetBranchId,
    defaultBranchId
  );
  return {
    config: serializeShopConfig(config),
    isCustomOverride,
    resolvedBranchId: targetBranchId,
  };
}

export async function upsertBranchShopConfig(
  branchId: string | null,
  data: ShopConfigUpdateData
): Promise<SerializedShopConfig> {
  await ensureFulfillmentSchema();
  const normalizedBranchId = normalizeBranchId(branchId);

  if (normalizedBranchId) {
    const branchExists = await prisma.branch.findUnique({
      where: { id: normalizedBranchId },
      select: { id: true },
    });
    if (!branchExists) {
      throw new Error("ไม่พบสาขาที่ระบุ (Branch not found)");
    }
  }

  const existing = await prisma.shopConfig.findFirst({
    where: { branchId: normalizedBranchId },
  });

  const saved = existing
    ? await prisma.shopConfig.update({
        where: { id: existing.id },
        data: { ...data, branchId: normalizedBranchId },
      })
    : await prisma.shopConfig.create({
        data: { ...data, branchId: normalizedBranchId },
      });

  return serializeShopConfig(saved);
}

export async function deleteBranchShopConfig(branchId: string): Promise<void> {
  await ensureFulfillmentSchema();
  const normalizedBranchId = normalizeBranchId(branchId);
  if (!normalizedBranchId) {
    throw new Error("ไม่สามารถลบค่าเริ่มต้นกลาง (Global) ได้");
  }

  await prisma.shopConfig.deleteMany({
    where: { branchId: normalizedBranchId },
  });
}

export async function listShopConfigBranches(): Promise<{
  branches: BranchSummary[];
  overrideBranchIds: string[];
}> {
  await ensureFulfillmentSchema();
  const [branches, branchConfigs] = await Promise.all([
    prisma.branch.findMany({
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true },
    }),
    prisma.shopConfig.findMany({
      where: { branchId: { not: null } },
      select: { branchId: true },
    }),
  ]);

  const overrideBranchIds = branchConfigs
    .map((c) => c.branchId)
    .filter((id): id is string => typeof id === "string");

  return { branches, overrideBranchIds };
}
