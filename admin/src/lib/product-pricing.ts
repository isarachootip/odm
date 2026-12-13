export type NumericLike = number | string | { toString(): string } | null | undefined;
export type DateLike = Date | string | null | undefined;

export interface ProductPriceInput {
  price: NumericLike;
  promotionPrice?: NumericLike;
  promotionStart?: DateLike;
  promotionEnd?: DateLike;
}

export interface ResolvedProductPricing {
  regularPrice: number;
  effectivePrice: number;
  salePrice: number | undefined;
  isOnPromotion: boolean;
}

export interface ParsedPromotionPriceFields {
  promotionPrice: number | null;
  promotionStart: Date | null;
  promotionEnd: Date | null;
}

export type PromotionPriceParseResult =
  | { ok: true; data: ParsedPromotionPriceFields }
  | { ok: false; error: string };

function toNumber(value: NumericLike): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = typeof value === "number" ? value : Number(value.toString());
  return Number.isFinite(num) ? num : null;
}

function toTimestamp(value: DateLike): number | null {
  if (!value) return null;
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(ms) ? null : ms;
}

export function resolveProductPricing(
  product: ProductPriceInput,
  now: Date = new Date()
): ResolvedProductPricing {
  const regularPrice = toNumber(product.price) ?? 0;
  const promoPrice = toNumber(product.promotionPrice);

  if (promoPrice === null || promoPrice < 0 || promoPrice >= regularPrice) {
    return { regularPrice, effectivePrice: regularPrice, salePrice: undefined, isOnPromotion: false };
  }

  const nowMs = now.getTime();
  const startMs = toTimestamp(product.promotionStart);
  const endMs = toTimestamp(product.promotionEnd);

  if (startMs !== null && nowMs < startMs) {
    return { regularPrice, effectivePrice: regularPrice, salePrice: undefined, isOnPromotion: false };
  }
  if (endMs !== null && nowMs > endMs) {
    return { regularPrice, effectivePrice: regularPrice, salePrice: undefined, isOnPromotion: false };
  }

  return {
    regularPrice,
    effectivePrice: promoPrice,
    salePrice: promoPrice,
    isOnPromotion: true,
  };
}

function parseFormDate(value: unknown, isEndOfDay: boolean): { ok: true; date: Date | null } | { ok: false } {
  if (value === null || value === undefined || value === "") {
    return { ok: true, date: null };
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? { ok: false } : { ok: true, date: value };
  }
  if (typeof value !== "string") return { ok: false };
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, date: null };

  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? `${trimmed}${isEndOfDay ? "T23:59:59.000Z" : "T00:00:00.000Z"}`
    : trimmed;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? { ok: false } : { ok: true, date: parsed };
}

export function parsePromotionPriceFields(raw: {
  promotionPrice?: unknown;
  promotionStart?: unknown;
  promotionEnd?: unknown;
}): PromotionPriceParseResult {
  const rawPrice =
    typeof raw.promotionPrice === "string"
      ? raw.promotionPrice.trim()
      : raw.promotionPrice;

  let promotionPrice: number | null = null;
  if (rawPrice !== null && rawPrice !== undefined && rawPrice !== "") {
    const parsedPrice = Number(rawPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return { ok: false, error: "ราคาโปรโมชันต้องเป็นตัวเลขที่ไม่ติดลบ" };
    }
    promotionPrice = parsedPrice;
  }

  const startParsed = parseFormDate(raw.promotionStart, false);
  const endParsed = parseFormDate(raw.promotionEnd, true);
  if (!startParsed.ok || !endParsed.ok) {
    return { ok: false, error: "รูปแบบวันที่โปรโมชันไม่ถูกต้อง" };
  }

  if (
    startParsed.date &&
    endParsed.date &&
    endParsed.date.getTime() < startParsed.date.getTime()
  ) {
    return { ok: false, error: "วันสิ้นสุดโปรโมชันต้องไม่น้อยกว่าวันเริ่มต้น" };
  }

  if (promotionPrice === null) {
    return { ok: true, data: { promotionPrice: null, promotionStart: null, promotionEnd: null } };
  }

  return {
    ok: true,
    data: {
      promotionPrice,
      promotionStart: startParsed.date,
      promotionEnd: endParsed.date,
    },
  };
}
