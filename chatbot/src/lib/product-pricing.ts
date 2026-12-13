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
