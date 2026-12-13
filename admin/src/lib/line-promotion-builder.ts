import type {
  LineBuildResult,
  LineFlexBubble,
  LineFlexTextNode,
  LineImageCarouselColumn,
  LinePromotionCardInput,
  LinePromotionFormat,
  LineUriAction,
} from "./line-promotion-types";

export type {
  LineBuildResult,
  LineFlexBubble,
  LineFlexCarouselMessage,
  LineImageCarouselColumn,
  LineImageCarouselMessage,
  LinePromotionCardInput,
  LinePromotionFormat,
  LinePromotionMessage,
  LineUriAction,
} from "./line-promotion-types";

export const LINE_IMAGE_CAROUSEL_MAX = 10;
export const LINE_FLEX_CAROUSEL_MAX = 12;
export const LINE_IMAGE_CAROUSEL_LABEL_MAX = 12;

function enrichProductActionUrl(url: string | null | undefined, promotionId: string): string | null | undefined {
  if (!url) return url;
  const trimmed = url.trim();
  if (!trimmed || /^https?:\/\//i.test(trimmed)) return trimmed;
  if (!/^\/product\/[^/?#]+/i.test(trimmed) || /[?&]promotionId=/i.test(trimmed)) return trimmed;
  const sep = trimmed.includes("?") ? "&" : "?";
  return `${trimmed}${sep}promotionId=${encodeURIComponent(promotionId)}`;
}

function resolveHttpsUrl(
  url: string | null | undefined,
  baseUrl: string,
  fallbackPath = "/promotions"
): string | null {
  const cleanBase = baseUrl.trim().replace(/\/+$/, "");
  const trimmed = (url ?? "").trim();
  const full = trimmed
    ? /^https?:\/\//i.test(trimmed)
      ? trimmed
      : cleanBase
        ? `${cleanBase}${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`
        : ""
    : cleanBase
      ? `${cleanBase}${fallbackPath}`
      : "";

  if (!full || !full.startsWith("https://")) return null;
  return full;
}

function truncateLabel(label: string, maxLen: number): string {
  const clean = label.trim() || "คลิก";
  return Array.from(clean).slice(0, maxLen).join("");
}

function formatDateRange(start: Date | string | null, end: Date | string | null): string | null {
  const fmt = (val: Date | string | null): string | null => {
    if (!val) return null;
    const d = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" });
  };
  const s = fmt(start);
  const e = fmt(end);
  if (s && e) return `${s} - ${e}`;
  if (s) return `เริ่ม ${s}`;
  if (e) return `ถึง ${e}`;
  return null;
}

export function buildLineImageCarouselMessage(
  promotions: readonly LinePromotionCardInput[],
  baseUrl: string,
  altText = "โปรโมชันพิเศษสำหรับคุณ"
): LineBuildResult {
  if (promotions.length === 0) {
    return { ok: false, error: "กรุณาเลือกโปรโมชันอย่างน้อย 1 รายการ" };
  }
  if (promotions.length > LINE_IMAGE_CAROUSEL_MAX) {
    return { ok: false, error: `Image Carousel ส่งได้สูงสุด ${LINE_IMAGE_CAROUSEL_MAX} การ์ด` };
  }

  const columns: LineImageCarouselColumn[] = [];
  for (const promo of promotions) {
    const imageUrl = resolveHttpsUrl(promo.imageUrl, baseUrl);
    if (!imageUrl) {
      return { ok: false, error: `รูปภาพของ "${promo.title}" ต้องเป็นลิงก์ https:// ที่เข้าถึงได้จากภายนอก` };
    }
    const uri = resolveHttpsUrl(
      enrichProductActionUrl(promo.actionUrl, promo.id),
      baseUrl,
      `/promotions/${promo.id}`
    );
    if (!uri) {
      return { ok: false, error: `ลิงก์ปลายทางของ "${promo.title}" ต้องขึ้นต้นด้วย https://` };
    }
    columns.push({
      imageUrl,
      action: {
        type: "uri",
        label: truncateLabel(promo.actionLabel, LINE_IMAGE_CAROUSEL_LABEL_MAX),
        uri,
      },
    });
  }

  return {
    ok: true,
    message: {
      type: "template",
      altText: truncateLabel(altText, 400),
      template: { type: "image_carousel", columns },
    },
  };
}

export function buildLineFlexCarouselMessage(
  promotions: readonly LinePromotionCardInput[],
  baseUrl: string,
  altText = "โปรโมชันพิเศษสำหรับคุณ"
): LineBuildResult {
  if (promotions.length === 0) {
    return { ok: false, error: "กรุณาเลือกโปรโมชันอย่างน้อย 1 รายการ" };
  }
  if (promotions.length > LINE_FLEX_CAROUSEL_MAX) {
    return { ok: false, error: `Flex Carousel ส่งได้สูงสุด ${LINE_FLEX_CAROUSEL_MAX} การ์ด` };
  }

  const bubbles: LineFlexBubble[] = [];
  for (const promo of promotions) {
    const imageUrl = resolveHttpsUrl(promo.imageUrl, baseUrl);
    if (!imageUrl) {
      return { ok: false, error: `รูปภาพของ "${promo.title}" ต้องเป็นลิงก์ https://` };
    }
    const uri = resolveHttpsUrl(
      enrichProductActionUrl(promo.actionUrl, promo.id),
      baseUrl,
      `/promotions/${promo.id}`
    );
    if (!uri) {
      return { ok: false, error: `ลิงก์ปลายทางของ "${promo.title}" ต้องขึ้นต้นด้วย https://` };
    }

    const action: LineUriAction = { type: "uri", label: truncateLabel(promo.actionLabel, 20), uri };
    const bodyContents: LineFlexTextNode[] = [];
    if (promo.badgeText) {
      bodyContents.push({ type: "text", text: promo.badgeText, size: "xs", weight: "bold", color: "#EA580C" });
    }
    bodyContents.push({ type: "text", text: promo.title, weight: "bold", size: "md", wrap: true, maxLines: 2 });
    if (promo.subtitle) {
      bodyContents.push({ type: "text", text: promo.subtitle, size: "sm", color: "#334155", wrap: true, maxLines: 2 });
    }
    if (promo.description) {
      bodyContents.push({ type: "text", text: promo.description, size: "xs", color: "#64748B", wrap: true, maxLines: 3 });
    }
    const period = formatDateRange(promo.startDate, promo.endDate);
    if (period) {
      bodyContents.push({ type: "text", text: `ระยะเวลา: ${period}`, size: "xs", color: "#94A3B8", margin: "sm" });
    }

    bubbles.push({
      type: "bubble",
      size: "kilo",
      hero: { type: "image", url: imageUrl, size: "full", aspectRatio: "1:1", aspectMode: "cover", action },
      body: { type: "box", layout: "vertical", spacing: "sm", contents: bodyContents },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        contents: [{ type: "button", style: "primary", height: "sm", color: "#EA580C", action }],
      },
    });
  }

  return {
    ok: true,
    message: {
      type: "flex",
      altText: truncateLabel(altText, 400),
      contents: { type: "carousel", contents: bubbles },
    },
  };
}

export function buildLinePromotionMessage(
  format: LinePromotionFormat,
  promotions: readonly LinePromotionCardInput[],
  baseUrl: string,
  altText?: string
): LineBuildResult {
  if (format === "flex_carousel") {
    return buildLineFlexCarouselMessage(promotions, baseUrl, altText);
  }
  return buildLineImageCarouselMessage(promotions, baseUrl, altText);
}
