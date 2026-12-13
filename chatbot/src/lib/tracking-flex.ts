import type { messagingApi } from "@line/bot-sdk";

export interface TrackedOrderSummary {
  id: string;
  orderNumber: string | null;
  queueNumber: number | null;
  status: string;
  total: number;
  createdAt: Date;
  itemNames: string[];
}

function getAdminBaseUrl(): string {
  const raw = process.env.ADMIN_URL || "https://jhousec.online";
  return raw.endsWith("/") ? raw.slice(0, -1) : raw;
}

function getStatusDisplay(status: string): { label: string; color: string } {
  switch (status) {
    case "PENDING":
      return { label: "⏳ รอชำระเงิน", color: "#D97706" };
    case "PAID":
      return { label: "✅ รับออเดอร์แล้ว", color: "#059669" };
    case "PROCESSING":
      return { label: "🍳 กำลังปรุงอาหาร", color: "#2563EB" };
    case "SHIPPED":
      return { label: "🍽️ พร้อมเสิร์ฟ / กำลังจัดส่ง", color: "#7C3AED" };
    case "COMPLETED":
      return { label: "🎉 เสร็จสมบูรณ์", color: "#15803D" };
    case "CANCELLED":
      return { label: "❌ ยกเลิกแล้ว", color: "#DC2626" };
    default:
      return { label: status, color: "#4B5563" };
  }
}

export function createOrderTrackingFlexMessage(
  orders: TrackedOrderSummary[]
): messagingApi.FlexMessage {
  const trackerUrl = `${getAdminBaseUrl()}/th/tracker`;

  const orderRows = orders.slice(0, 3).map((order) => {
    const statusInfo = getStatusDisplay(order.status);
    const code = order.orderNumber || order.id.slice(-6).toUpperCase();
    const queueLabel = order.queueNumber ? `คิว #${order.queueNumber}` : "รอออกคิว";
    const itemsPreview =
      order.itemNames.length > 0 ? order.itemNames.slice(0, 3).join(", ") : "-";

    return {
      type: "box" as const,
      layout: "vertical" as const,
      backgroundColor: "#F9FAFB",
      cornerRadius: "8px",
      paddingAll: "10px",
      spacing: "xs" as const,
      contents: [
        {
          type: "box" as const,
          layout: "horizontal" as const,
          contents: [
            {
              type: "text" as const,
              text: `${queueLabel} (#${code})`,
              size: "sm" as const,
              weight: "bold" as const,
              color: "#111827",
              flex: 3,
            },
            {
              type: "text" as const,
              text: `${order.total.toFixed(0)} บ.`,
              size: "sm" as const,
              weight: "bold" as const,
              color: "#B45309",
              align: "end" as const,
              flex: 1,
            },
          ],
        },
        {
          type: "text" as const,
          text: statusInfo.label,
          size: "xs" as const,
          weight: "bold" as const,
          color: statusInfo.color,
        },
        {
          type: "text" as const,
          text: itemsPreview,
          size: "xs" as const,
          color: "#6B7280",
          wrap: true,
        },
      ],
    };
  });

  return {
    type: "flex",
    altText: "ติดตามสถานะออเดอร์ของคุณ",
    contents: {
      type: "bubble",
      size: "mega",
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#1E293B",
        paddingAll: "14px",
        contents: [
          {
            type: "text",
            text: "📦 ติดตามสถานะอาหารของคุณ",
            color: "#FFFFFF",
            weight: "bold",
            size: "md",
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        paddingAll: "14px",
        contents: orderRows,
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
            color: "#D97706",
            height: "sm",
            action: {
              type: "uri",
              label: "เปิดหน้าติดตามบนเว็บ",
              uri: trackerUrl,
            },
          },
        ],
      },
    },
  };
}
