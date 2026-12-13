import type { messagingApi } from "@line/bot-sdk";
import {
  LOYALTY_POINTS_PER_ITEM,
  LOYALTY_REWARD_LABEL,
  createLoyaltyToken,
} from "./loyalty-rules";
import type { CustomerLoyaltyView } from "./loyalty-service";

function getAdminBaseUrl(): string {
  const raw = process.env.ADMIN_URL || "https://jhousec.online";
  return raw.endsWith("/") ? raw.slice(0, -1) : raw;
}

export function createLoyaltyCardFlexMessage(
  view: CustomerLoyaltyView
): messagingApi.FlexMessage {
  const { summary } = view;
  const token = createLoyaltyToken(view.lineUserId);
  const pointsUrl = `${getAdminBaseUrl()}/th/points?token=${encodeURIComponent(token)}`;

  const statusLine = summary.canRedeem
    ? `🎁 พร้อมแลก ${LOYALTY_REWARD_LABEL} (${summary.redeemableCount} สิทธิ์)!`
    : `สะสมอีก ${summary.remainingForReward} คะแนน รับฟรี ${LOYALTY_REWARD_LABEL}`;

  const recentRows = view.transactions.slice(0, 3).map((tx) => ({
    type: "box" as const,
    layout: "horizontal" as const,
    margin: "xs" as const,
    contents: [
      {
        type: "text" as const,
        text: tx.note || tx.type,
        size: "xs" as const,
        color: "#4B5563",
        flex: 4,
        wrap: true,
      },
      {
        type: "text" as const,
        text: `${tx.delta >= 0 ? "+" : ""}${tx.delta}`,
        size: "xs" as const,
        weight: "bold" as const,
        align: "end" as const,
        flex: 1,
        color: tx.delta >= 0 ? "#16A34A" : "#DC2626",
      },
    ],
  }));

  const progressWidth = `${Math.max(4, summary.progressPercent)}%`;

  return {
    type: "flex",
    altText: `บัตรสะสมแต้ม J-House: คุณมี ${summary.points} คะแนน`,
    contents: {
      type: "bubble",
      size: "mega",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#78350F",
        paddingAll: "16px",
        contents: [
          {
            type: "text",
            text: "J-HOUSE MEMBER CARD",
            color: "#FDE68A",
            size: "xs",
            weight: "bold",
          },
          {
            type: "text",
            text: view.displayName,
            color: "#FFFFFF",
            size: "lg",
            weight: "bold",
            margin: "xs",
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "md",
        paddingAll: "16px",
        contents: [
          {
            type: "box",
            layout: "baseline",
            contents: [
              {
                type: "text",
                text: `${summary.points}`,
                size: "3xl",
                weight: "bold",
                color: "#B45309",
                flex: 0,
              },
              {
                type: "text",
                text: ` / ${summary.rewardThreshold} คะแนน`,
                size: "sm",
                color: "#6B7280",
                margin: "sm",
              },
            ],
          },
          {
            type: "box",
            layout: "vertical",
            backgroundColor: "#E5E7EB",
            height: "10px",
            cornerRadius: "5px",
            contents: [
              {
                type: "box",
                layout: "vertical",
                width: progressWidth,
                height: "10px",
                backgroundColor: summary.canRedeem ? "#16A34A" : "#F59E0B",
                cornerRadius: "5px",
                contents: [],
              },
            ],
          },
          {
            type: "text",
            text: statusLine,
            size: "xs",
            weight: "bold",
            color: summary.canRedeem ? "#15803D" : "#92400E",
            wrap: true,
          },
          {
            type: "text",
            text: `✨ สั่งอาหารรับ +${LOYALTY_POINTS_PER_ITEM} แต้ม / จาน`,
            size: "xs",
            color: "#6B7280",
          },
          ...(recentRows.length > 0
            ? [
                { type: "separator" as const, margin: "md" as const },
                {
                  type: "text" as const,
                  text: "ประวัติล่าสุด",
                  size: "xs" as const,
                  weight: "bold" as const,
                  color: "#374151",
                },
                ...recentRows,
              ]
            : []),
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        paddingAll: "12px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#B45309",
            height: "sm",
            action: {
              type: "uri",
              label: "ดูหน้าสะสมแต้มของฉัน",
              uri: pointsUrl,
            },
          },
          {
            type: "button",
            style: "secondary",
            height: "sm",
            action: {
              type: "message",
              label: "สั่งอาหารสะสมแต้ม",
              text: "เมนู",
            },
          },
        ],
      },
    },
  };
}
