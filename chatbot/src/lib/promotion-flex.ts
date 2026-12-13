import type { messagingApi } from "@line/bot-sdk";
import { getCampaignStatus } from "./campaign-pricing";
import type { LinePromotionRecord } from "./promotion-service";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1509042239860-f550ce710b93?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=60";

function getAdminBaseUrl(): string {
  return (process.env.ADMIN_URL || "https://jhousec.online").replace(/\/+$/, "");
}

function resolveSafeHttpsUrl(rawUrl: string | null | undefined, fallbackPath?: string): string {
  const baseUrl = getAdminBaseUrl();
  const trimmed = (rawUrl ?? "").trim();
  const candidate = trimmed
    ? /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `${baseUrl}${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`
    : fallbackPath
      ? `${baseUrl}${fallbackPath}`
      : FALLBACK_IMAGE;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "https:" && parsed.href.length < 1000) {
      return parsed.href;
    }
  } catch {
    // Fallback below
  }
  return fallbackPath ? `${baseUrl}${fallbackPath}` : FALLBACK_IMAGE;
}

function formatDateRange(start: Date | null, end: Date | null): string | null {
  const fmt = (d: Date | null): string | null => {
    if (!d || Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" });
  };
  const s = fmt(start);
  const e = fmt(end);
  if (s && e) return `${s} – ${e}`;
  if (s) return `เริ่ม ${s}`;
  if (e) return `ถึง ${e}`;
  return null;
}

export function createPromotionCampaignCarousel(
  promotions: readonly LinePromotionRecord[],
  now: Date = new Date()
): messagingApi.FlexMessage {
  const bubbles: messagingApi.FlexBubble[] = promotions.slice(0, 12).map((promo) => {
    const status = getCampaignStatus(promo, now);
    const period = formatDateRange(promo.startDate, promo.endDate);
    const heroImage = resolveSafeHttpsUrl(promo.imageUrl);
    const webUrl = resolveSafeHttpsUrl(promo.actionUrl, `/promotions/${promo.id}`);
    const activeItems = promo.items.filter((item) => item.product.isActive);

    const bodyContents: messagingApi.FlexComponent[] = [];

    const badgeLabels: string[] = [];
    if (promo.badgeText) badgeLabels.push(promo.badgeText);
    if (status === "SCHEDULED") badgeLabels.push("🕒 เปิดสั่งล่วงหน้า");
    if (badgeLabels.length > 0) {
      bodyContents.push({
        type: "text",
        text: badgeLabels.join(" • "),
        size: "xs",
        weight: "bold",
        color: status === "SCHEDULED" ? "#2563EB" : "#DC2626",
        wrap: true,
      });
    }

    bodyContents.push({
      type: "text",
      text: promo.title.slice(0, 80),
      weight: "bold",
      size: "md",
      wrap: true,
      margin: "xs",
    });

    if (promo.subtitle) {
      bodyContents.push({
        type: "text",
        text: promo.subtitle.slice(0, 100),
        size: "xs",
        color: "#EA580C",
        weight: "bold",
        wrap: true,
        margin: "xs",
      });
    }

    if (activeItems.length > 0) {
      const previewLines = activeItems
        .slice(0, 3)
        .map((item) => `• ${item.product.name} ฿${Number(item.promoPrice)}`)
        .join("\n");
      bodyContents.push({
        type: "text",
        text: previewLines,
        size: "xs",
        color: "#334155",
        wrap: true,
        margin: "sm",
      });
    } else if (promo.description) {
      bodyContents.push({
        type: "text",
        text: promo.description.slice(0, 120),
        size: "xs",
        color: "#64748B",
        wrap: true,
        margin: "sm",
      });
    }

    if (period) {
      bodyContents.push({
        type: "text",
        text: `📅 ${period}`,
        size: "xxs",
        color: "#94A3B8",
        margin: "sm",
      });
    }

    const footerContents: messagingApi.FlexComponent[] = activeItems.length > 0
      ? [
          {
            type: "button",
            style: "primary",
            height: "sm",
            color: "#EA580C",
            action: {
              type: "postback",
              label: "ดูเมนูราคาโปรโมชัน",
              data: `action=view_promotion&promotionId=${encodeURIComponent(promo.id)}`,
              displayText: `ดูโปรโมชัน ${promo.title.slice(0, 40)}`,
            },
          },
          {
            type: "button",
            style: "secondary",
            height: "sm",
            action: {
              type: "uri",
              label: "ดูรายละเอียดบนเว็บ",
              uri: webUrl,
            },
          },
        ]
      : [
          {
            type: "button",
            style: "primary",
            height: "sm",
            color: "#EA580C",
            action: {
              type: "uri",
              label: (promo.actionLabel || "ดูโปรโมชัน").slice(0, 20),
              uri: webUrl,
            },
          },
        ];

    return {
      type: "bubble",
      size: "kilo",
      hero: {
        type: "image",
        url: heroImage,
        size: "full",
        aspectRatio: "1:1",
        aspectMode: "cover",
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "xs",
        paddingAll: "12px",
        contents: bodyContents,
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        paddingAll: "12px",
        contents: footerContents,
      },
    };
  });

  return {
    type: "flex",
    altText: "🔥 โปรโมชันพิเศษสำหรับคุณ",
    contents: {
      type: "carousel",
      contents: bubbles,
    },
  };
}
