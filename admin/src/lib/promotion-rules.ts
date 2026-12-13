export type PromotionStatus = "ACTIVE" | "SCHEDULED" | "EXPIRED" | "INACTIVE";

export interface PromotionDTO {
  id: string;
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  description: string | null;
  imageUrl: string;
  actionLabel: string;
  actionUrl: string | null;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
  sortOrder: number;
  branchId: string | null;
  branchName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ValidatedPromotionInput {
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  description: string | null;
  imageUrl: string;
  actionLabel: string;
  actionUrl: string | null;
  startDate: Date | null;
  endDate: Date | null;
  isActive: boolean;
  sortOrder: number;
  branchId: string | null;
}

export type PromotionValidationResult =
  | { ok: true; data: ValidatedPromotionInput }
  | { ok: false; error: string };

interface ScheduleLike {
  isActive: boolean;
  startDate: Date | string | null;
  endDate: Date | string | null;
}

function asOptionalTrimmed(value: unknown, maxLength = 500): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function parseOptionalDate(value: unknown): { ok: true; date: Date | null } | { ok: false } {
  if (value === null || value === undefined || value === "") {
    return { ok: true, date: null };
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? { ok: false } : { ok: true, date: value };
  }
  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? { ok: false } : { ok: true, date: parsed };
  }
  return { ok: false };
}

export function validatePromotionInput(raw: unknown): PromotionValidationResult {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "ข้อมูลโปรโมชันไม่ถูกต้อง" };
  }

  const input = raw as Record<string, unknown>;
  const title = asOptionalTrimmed(input.title, 160);
  if (!title) {
    return { ok: false, error: "กรุณาระบุชื่อโปรโมชัน" };
  }

  const imageUrl = asOptionalTrimmed(input.imageUrl, 1000);
  if (!imageUrl) {
    return { ok: false, error: "กรุณาอัปโหลดหรือระบุรูปภาพโปรโมชัน" };
  }

  const startParsed = parseOptionalDate(input.startDate);
  const endParsed = parseOptionalDate(input.endDate);
  if (!startParsed.ok || !endParsed.ok) {
    return { ok: false, error: "รูปแบบวันที่เริ่มต้นหรือสิ้นสุดไม่ถูกต้อง" };
  }

  if (startParsed.date && endParsed.date && endParsed.date.getTime() < startParsed.date.getTime()) {
    return { ok: false, error: "วันสิ้นสุดต้องไม่น้อยกว่าวันเริ่มต้น" };
  }

  const rawSort =
    typeof input.sortOrder === "number"
      ? input.sortOrder
      : typeof input.sortOrder === "string" && input.sortOrder.trim() !== ""
        ? Number.parseInt(input.sortOrder, 10)
        : 0;
  const sortOrder = Number.isFinite(rawSort) ? Math.trunc(rawSort) : 0;

  const isActive = typeof input.isActive === "boolean" ? input.isActive : true;
  const actionLabel = asOptionalTrimmed(input.actionLabel, 40) ?? "คลิก";

  return {
    ok: true,
    data: {
      title,
      subtitle: asOptionalTrimmed(input.subtitle, 200),
      badgeText: asOptionalTrimmed(input.badgeText, 40),
      description: asOptionalTrimmed(input.description, 1000),
      imageUrl,
      actionLabel,
      actionUrl: asOptionalTrimmed(input.actionUrl, 1000),
      startDate: startParsed.date,
      endDate: endParsed.date,
      isActive,
      sortOrder,
      branchId: asOptionalTrimmed(input.branchId, 100),
    },
  };
}

function toTimestamp(value: Date | string | null): number | null {
  if (!value) return null;
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

export function getPromotionStatus(
  promo: ScheduleLike,
  now: Date = new Date()
): PromotionStatus {
  if (!promo.isActive) return "INACTIVE";
  const nowMs = now.getTime();
  const startMs = toTimestamp(promo.startDate);
  const endMs = toTimestamp(promo.endDate);

  if (startMs !== null && nowMs < startMs) return "SCHEDULED";
  if (endMs !== null && nowMs > endMs) return "EXPIRED";
  return "ACTIVE";
}

export function filterActivePromotions<T extends ScheduleLike & { sortOrder: number }>(
  promotions: readonly T[],
  now: Date = new Date()
): T[] {
  return promotions
    .filter((item) => getPromotionStatus(item, now) === "ACTIVE")
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function resolvePublicUrl(url: string | null | undefined, baseUrl: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const normalizedBase = baseUrl.trim().replace(/\/+$/, "");
  if (!normalizedBase) return null;
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${normalizedBase}${normalizedPath}`;
}
