export type PackagingFeeType = "PER_ORDER" | "PER_ITEM" | "FREE";
export type RiderDispatchMode = "INTERNAL_LINE" | "MANUAL";

export interface ShopConfigUpdateData {
  isBusyMode: boolean;
  busyMessage: string | null;
  isScheduleEnabled: boolean;
  openTime: string | null;
  closeTime: string | null;
  logoUrl: string | null;
  isDineInEnabled: boolean;
  isTableBookingEnabled: boolean;
  isTakeawayEnabled: boolean;
  packagingFeeType: PackagingFeeType;
  packagingFeeAmount: number;
  freePackagingMinOrder: number;
  isDeliveryEnabled: boolean;
  deliveryFeeFlat: number;
  freeDeliveryThreshold: number;
  riderDispatchMode: RiderDispatchMode;
  riderLineGroupId: string | null;
  isPreorderEnabled: boolean;
  preorderMinDaysAhead: number;
  preorderMaxDaysAhead: number;
}

export interface ParsedShopConfigPayload {
  branchId: string | null;
  data: ShopConfigUpdateData;
}

export interface EffectiveConfigSelection<T> {
  config: T | null;
  isCustomOverride: boolean;
}

const VALID_PACKAGING_TYPES: readonly PackagingFeeType[] = ["PER_ORDER", "PER_ITEM", "FREE"];
const VALID_RIDER_MODES: readonly RiderDispatchMode[] = ["INTERNAL_LINE", "MANUAL"];

export function normalizeBranchId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.toUpperCase() === "GLOBAL") return null;
  return trimmed;
}

export function selectEffectiveShopConfig<T extends { branchId: string | null }>(
  configs: readonly T[],
  targetBranchId: string | null,
  fallbackBranchId: string | null = null
): EffectiveConfigSelection<T> {
  if (configs.length === 0) {
    return { config: null, isCustomOverride: false };
  }

  if (targetBranchId) {
    const branchMatch = configs.find((c) => c.branchId === targetBranchId);
    if (branchMatch) {
      return { config: branchMatch, isCustomOverride: true };
    }

    if (fallbackBranchId && fallbackBranchId !== targetBranchId) {
      const defaultBranchMatch = configs.find((c) => c.branchId === fallbackBranchId);
      if (defaultBranchMatch) {
        return { config: defaultBranchMatch, isCustomOverride: false };
      }
    }
  }

  const globalMatch = configs.find((c) => c.branchId === null) ?? configs[0];
  return { config: globalMatch ?? null, isCustomOverride: false };
}

function parseNonNegativeNumber(value: unknown, field: string, fallback: number): number {
  if (value === undefined || value === null || value === "") return fallback;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`Invalid non-negative number for ${field}`);
  }
  return num;
}

function parseOptionalString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  return fallback;
}

export function parseShopConfigPayload(raw: unknown): ParsedShopConfigPayload {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Invalid payload: expected JSON object");
  }

  const obj = raw as Record<string, unknown>;
  const packagingFeeType = (obj.packagingFeeType ?? "PER_ORDER") as PackagingFeeType;
  if (!VALID_PACKAGING_TYPES.includes(packagingFeeType)) {
    throw new Error(`Invalid packagingFeeType: ${String(obj.packagingFeeType)}`);
  }

  const riderDispatchMode = (obj.riderDispatchMode ?? "INTERNAL_LINE") as RiderDispatchMode;
  if (!VALID_RIDER_MODES.includes(riderDispatchMode)) {
    throw new Error(`Invalid riderDispatchMode: ${String(obj.riderDispatchMode)}`);
  }

  return {
    branchId: normalizeBranchId(obj.branchId),
    data: {
      isBusyMode: parseBoolean(obj.isBusyMode, false),
      busyMessage: parseOptionalString(obj.busyMessage),
      isScheduleEnabled: parseBoolean(obj.isScheduleEnabled, false),
      openTime: parseOptionalString(obj.openTime),
      closeTime: parseOptionalString(obj.closeTime),
      logoUrl: parseOptionalString(obj.logoUrl),
      isDineInEnabled: parseBoolean(obj.isDineInEnabled, false),
      isTableBookingEnabled: parseBoolean(obj.isTableBookingEnabled, false),
      isTakeawayEnabled: parseBoolean(obj.isTakeawayEnabled, true),
      packagingFeeType,
      packagingFeeAmount: parseNonNegativeNumber(obj.packagingFeeAmount, "packagingFeeAmount", 0),
      freePackagingMinOrder: parseNonNegativeNumber(obj.freePackagingMinOrder, "freePackagingMinOrder", 0),
      isDeliveryEnabled: parseBoolean(obj.isDeliveryEnabled, true),
      deliveryFeeFlat: parseNonNegativeNumber(obj.deliveryFeeFlat, "deliveryFeeFlat", 50),
      freeDeliveryThreshold: parseNonNegativeNumber(obj.freeDeliveryThreshold, "freeDeliveryThreshold", 1000),
      riderDispatchMode,
      riderLineGroupId: parseOptionalString(obj.riderLineGroupId),
      isPreorderEnabled: parseBoolean(obj.isPreorderEnabled, true),
      preorderMinDaysAhead: Math.trunc(parseNonNegativeNumber(obj.preorderMinDaysAhead, "preorderMinDaysAhead", 1)),
      preorderMaxDaysAhead: Math.trunc(parseNonNegativeNumber(obj.preorderMaxDaysAhead, "preorderMaxDaysAhead", 7)),
    },
  };
}
