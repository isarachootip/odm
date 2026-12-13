export interface BranchOverrideInput {
  branchId: string;
  isActive: boolean;
}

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

export interface SessionActor {
  role?: string | null;
  branchId?: string | null;
}

const BRANCH_OPERATOR_ROLES = new Set(["STAFF", "SUPERVISOR"]);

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

export function canToggleBranchCatalog(
  actor: SessionActor | null | undefined,
  targetBranchId: string
): boolean {
  const normalizedTarget = targetBranchId.trim();
  if (!actor?.role || !normalizedTarget) {
    return false;
  }

  if (actor.role === "ADMIN") {
    return true;
  }

  if (BRANCH_OPERATOR_ROLES.has(actor.role)) {
    const actorBranch = actor.branchId?.trim() || "";
    return actorBranch.length > 0 && actorBranch === normalizedTarget;
  }

  return false;
}

export function resolveAdminScopedBranchId(
  actor: SessionActor | null | undefined,
  requestedBranchId?: string | null
): string | null {
  if (!actor?.role) {
    return null;
  }

  if (actor.role === "ADMIN") {
    const normalized = requestedBranchId?.trim() || "";
    if (!normalized || normalized.toUpperCase() === "ALL") {
      return null;
    }
    return normalized;
  }

  if (BRANCH_OPERATOR_ROLES.has(actor.role)) {
    return actor.branchId?.trim() || null;
  }

  return null;
}

export function parseBranchOverridesInput(rawJson: string | null): BranchOverrideInput[] {
  if (!rawJson || !rawJson.trim()) {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error("Invalid branch overrides JSON");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Invalid branch overrides payload: expected array");
  }

  const deduped = new Map<string, boolean>();
  for (const item of parsed) {
    if (!item || typeof item !== "object") {
      throw new Error("Invalid branch override entry");
    }
    const candidate = item as Record<string, unknown>;
    const branchId = typeof candidate.branchId === "string" ? candidate.branchId.trim() : "";
    if (!branchId || typeof candidate.isActive !== "boolean") {
      throw new Error("Invalid branch override entry: branchId and boolean isActive required");
    }
    deduped.set(branchId, candidate.isActive);
  }

  return Array.from(deduped.entries()).map(([branchId, isActive]) => ({
    branchId,
    isActive,
  }));
}

export function countDisabledBranches(
  branchConfigs: ReadonlyArray<{ branchId: string; isActive: boolean }>
): number {
  return branchConfigs.filter((cfg) => !cfg.isActive).length;
}
