export const DINE_IN_FEATURE_ACTIVE = false;

export interface DeliveryFeatureFlags {
  isDineInEnabled?: boolean | null;
  isTakeawayEnabled?: boolean | null;
  isDeliveryEnabled?: boolean | null;
}

export interface LineQuickReplyMessageItem {
  type: "action";
  action: {
    type: "message";
    label: string;
    text: string;
  };
}

export function pickBranchShopConfig<T extends { branchId: string | null }>(
  configs: readonly T[],
  targetBranchId: string | null,
  fallbackBranchId: string | null = null
): T | null {
  if (configs.length === 0) return null;

  if (targetBranchId) {
    const branchMatch = configs.find((c) => c.branchId === targetBranchId);
    if (branchMatch) return branchMatch;
  }

  if (fallbackBranchId) {
    const defaultBranchMatch = configs.find((c) => c.branchId === fallbackBranchId);
    if (defaultBranchMatch) return defaultBranchMatch;
  }

  return configs.find((c) => c.branchId === null) ?? configs[0] ?? null;
}

export function buildDeliveryQuickReplyItems(
  config: DeliveryFeatureFlags | null | undefined
): LineQuickReplyMessageItem[] {
  const items: LineQuickReplyMessageItem[] = [];

  if (DINE_IN_FEATURE_ACTIVE && config?.isDineInEnabled === true) {
    items.push({
      type: "action",
      action: { type: "message", label: "🍽️ ทานที่ร้าน (Dine-in)", text: "ทานที่ร้าน" },
    });
  }

  items.push({
    type: "action",
    action: { type: "message", label: "🏠 รับเอง (Pickup)", text: "รับเอง" },
  });

  if (config?.isTakeawayEnabled ?? true) {
    items.push({
      type: "action",
      action: { type: "message", label: "🥡 Takehome", text: "Takehome" },
    });
  }

  if (config?.isDeliveryEnabled ?? true) {
    items.push({
      type: "action",
      action: { type: "message", label: "🚚 จัดส่ง (Delivery)", text: "จัดส่ง" },
    });
  }

  return items;
}

export function buildDeliveryOptionsHint(
  config: DeliveryFeatureFlags | null | undefined
): string {
  const lines: string[] = [];

  if (DINE_IN_FEATURE_ACTIVE && config?.isDineInEnabled === true) {
    lines.push("- พิมพ์ **ทานที่ร้าน**");
  }
  lines.push("- พิมพ์ **รับเอง**");
  if (config?.isTakeawayEnabled ?? true) {
    lines.push("- พิมพ์ **Takehome**");
  }
  if (config?.isDeliveryEnabled ?? true) {
    lines.push("- พิมพ์ **จัดส่ง**");
  }

  return `กรุณาเลือก:\n${lines.join("\n")}`;
}
