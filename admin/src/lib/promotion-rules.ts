import type { PromotionItemInput, PromotionStatus, PromotionValidationResult } from "./promotion-types";
export type {
  PromotionDTO, PromotionItemDTO, PromotionItemInput,
  PromotionStatus, PromotionValidationResult, ValidatedPromotionInput,
} from "./promotion-types";

interface ScheduleLike {
  isActive: boolean;
  archivedAt?: Date | string | null;
  startDate: Date | string | null;
  endDate: Date | string | null;
}

function asOptionalTrimmed(value: unknown, maxLength = 500): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : null;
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

function parsePromotionItems(
  rawItems: unknown
): { ok: true; items: PromotionItemInput[] } | { ok: false; error: string } {
  if (rawItems === undefined || rawItems === null) {
    return { ok: true, items: [] };
  }
  if (!Array.isArray(rawItems)) {
    return { ok: false, error: "รูปแบบรายการสินค้าในแคมเปญไม่ถูกต้อง" };
  }

  const seen = new Set<string>();
  const items: PromotionItemInput[] = [];

  for (let idx = 0; idx < rawItems.length; idx += 1) {
    const entry = rawItems[idx];
    if (!entry || typeof entry !== "object") {
      return { ok: false, error: "ข้อมูลสินค้าในแคมเปญไม่ถูกต้อง" };
    }
    const row = entry as Record<string, unknown>;
    const productId = asOptionalTrimmed(row.productId, 100);
    if (!productId) {
      return { ok: false, error: "กรุณาระบุรหัสสินค้า (SKU) ให้ครบถ้วน" };
    }
    if (seen.has(productId)) continue;

    const price = Number(row.promoPrice);
    if (!Number.isFinite(price) || price < 0) {
      return { ok: false, error: "ราคาพิเศษของสินค้าต้องเป็นตัวเลขที่ไม่ติดลบ" };
    }
    const rawOrder = typeof row.sortOrder === "number" ? row.sortOrder : idx;
    seen.add(productId);
    items.push({
      productId,
      promoPrice: price,
      sortOrder: Number.isFinite(rawOrder) ? Math.trunc(rawOrder) : idx,
    });
  }

  return { ok: true, items };
}

export function validatePromotionInput(raw: unknown): PromotionValidationResult {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "ข้อมูลโปรโมชันไม่ถูกต้อง" };
  }

  const input = raw as Record<string, unknown>;
  const title = asOptionalTrimmed(input.title, 160);
  if (!title) return { ok: false, error: "กรุณาระบุชื่อโปรโมชัน" };

  const imageUrl = asOptionalTrimmed(input.imageUrl, 1000);
  if (!imageUrl) return { ok: false, error: "กรุณาอัปโหลดหรือระบุรูปภาพโปรโมชัน" };

  const startParsed = parseOptionalDate(input.startDate);
  const endParsed = parseOptionalDate(input.endDate);
  if (!startParsed.ok || !endParsed.ok) {
    return { ok: false, error: "รูปแบบวันที่เริ่มต้นหรือสิ้นสุดไม่ถูกต้อง" };
  }
  if (startParsed.date && endParsed.date && endParsed.date.getTime() < startParsed.date.getTime()) {
    return { ok: false, error: "วันสิ้นสุดต้องไม่น้อยกว่าวันเริ่มต้น" };
  }

  const parsedItems = parsePromotionItems(input.items);
  if (!parsedItems.ok) return { ok: false, error: parsedItems.error };

  const rawSort =
    typeof input.sortOrder === "number"
      ? input.sortOrder
      : typeof input.sortOrder === "string" && input.sortOrder.trim() !== ""
        ? Number.parseInt(input.sortOrder, 10)
        : 0;

  return {
    ok: true,
    data: {
      title,
      subtitle: asOptionalTrimmed(input.subtitle, 200),
      badgeText: asOptionalTrimmed(input.badgeText, 40),
      bannerTitle: asOptionalTrimmed(input.bannerTitle, 160),
      description: asOptionalTrimmed(input.description, 1000),
      footerText: asOptionalTrimmed(input.footerText, 200),
      lineOrderUrl: asOptionalTrimmed(input.lineOrderUrl, 1000),
      imageUrl,
      actionLabel: asOptionalTrimmed(input.actionLabel, 40) ?? "คลิก",
      actionUrl: asOptionalTrimmed(input.actionUrl, 1000),
      startDate: startParsed.date,
      endDate: endParsed.date,
      isActive: typeof input.isActive === "boolean" ? input.isActive : true,
      sortOrder: Number.isFinite(rawSort) ? Math.trunc(rawSort) : 0,
      branchId: asOptionalTrimmed(input.branchId, 100),
      items: parsedItems.items,
    },
  };
}

function toTimestamp(value: Date | string | null): number | null {
  if (!value) return null;
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

export function getPromotionStatus(promo: ScheduleLike, now: Date = new Date()): PromotionStatus {
  if (promo.archivedAt) return "ARCHIVED";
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

export function filterPublicPromotions<T extends ScheduleLike & { sortOrder: number }>(
  promotions: readonly T[],
  now: Date = new Date()
): T[] {
  const rank = (item: T): number => (getPromotionStatus(item, now) === "ACTIVE" ? 0 : 1);
  return promotions
    .filter((item) => {
      const st = getPromotionStatus(item, now);
      return st === "ACTIVE" || st === "SCHEDULED";
    })
    .sort((a, b) => rank(a) - rank(b) || a.sortOrder - b.sortOrder);
}

export function partitionPromotionsByHistory<
  T extends ScheduleLike & { sortOrder: number; updatedAt?: Date | string | null },
>(promotions: readonly T[], now: Date = new Date()): { current: T[]; history: T[] } {
  const current = filterPublicPromotions(promotions, now);
  const currentSet = new Set(current);
  const historyTs = (item: T): number => toTimestamp(item.archivedAt ?? null) ?? toTimestamp(item.updatedAt ?? null) ?? 0;
  const history = promotions.filter((item) => !currentSet.has(item)).sort((a, b) => historyTs(b) - historyTs(a));
  return { current, history };
}

export function resolvePublicUrl(url: string | null | undefined, baseUrl: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const normalizedBase = baseUrl.trim().replace(/\/+$/, "");
  if (!normalizedBase) return null;
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${normalizedBase}${normalizedPath}`;
}
