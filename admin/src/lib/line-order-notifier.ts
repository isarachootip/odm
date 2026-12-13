import { prisma } from "@/lib/prisma";
import type { LineNotificationOutcome } from "@/lib/slip-verification-rules";

interface LineMessagePayload {
  type: "text" | "flex";
  text?: string;
  altText?: string;
  contents?: Record<string, unknown>;
}

async function resolveLineToken(branchId: string | null | undefined): Promise<string | null> {
  if (branchId) {
    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      select: { lineChannelAccessToken: true },
    });
    if (branch?.lineChannelAccessToken?.trim()) {
      return branch.lineChannelAccessToken.trim();
    }
  }
  return process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim() || null;
}

async function pushLineMessages(
  lineUserId: string | null | undefined,
  branchId: string | null | undefined,
  messages: LineMessagePayload[]
): Promise<LineNotificationOutcome> {
  if (!lineUserId) {
    return {
      attempted: false,
      sent: false,
      reason: "เบอร์โทรนี้ยังไม่ได้ผูกกับ LINE OA (กดเพิ่มเพื่อน LINE ด้านล่างเพื่อรับแจ้งเตือนคิว)",
    };
  }

  const token = await resolveLineToken(branchId);
  if (!token) {
    return {
      attempted: false,
      sent: false,
      reason: "ยังไม่ได้ตั้งค่า LINE Channel Access Token สำหรับสาขานี้",
    };
  }

  try {
    const response = await fetch("https://api.line.me/v2/bot/message/push", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ to: lineUserId, messages }),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      console.error("LINE push failed:", response.status, errorBody);
      return {
        attempted: true,
        sent: false,
        reason: `ส่งข้อความไป LINE ไม่สำเร็จ (HTTP ${response.status})`,
      };
    }

    return {
      attempted: true,
      sent: true,
      reason: "ส่งข้อความแจ้งเตือนไปยัง LINE ของคุณเรียบร้อยแล้ว",
    };
  } catch (err: unknown) {
    console.error("LINE push network error:", err);
    return {
      attempted: true,
      sent: false,
      reason: "ไม่สามารถเชื่อมต่อ LINE API ได้ชั่วคราว",
    };
  }
}

export async function sendSlipApprovedLineNotice(params: {
  lineUserId: string | null | undefined;
  branchId: string | null | undefined;
  orderNumber: string;
  queueNumber: number;
  orderTotal: number;
  ordersAhead: number;
  estWaitMinutes: number;
  pointsAwarded?: { delta: number; balance: number } | null;
}): Promise<LineNotificationOutcome> {
  const flexBubble: Record<string, unknown> = {
    type: "bubble",
    size: "mega",
    header: {
      type: "box",
      layout: "vertical",
      backgroundColor: "#1DB446",
      contents: [
        {
          type: "text",
          text: "✅ ยืนยันการชำระเงินแล้ว",
          weight: "bold",
          color: "#FFFFFF",
          size: "lg",
          align: "center",
        },
      ],
    },
    body: {
      type: "box",
      layout: "vertical",
      spacing: "sm",
      contents: [
        { type: "text", text: "บัตรคิวของคุณ", align: "center", color: "#666666", size: "sm" },
        {
          type: "text",
          text: `A-${params.queueNumber}`,
          weight: "bold",
          size: "4xl",
          align: "center",
          color: "#111111",
        },
        {
          type: "text",
          text: `ออเดอร์ #${params.orderNumber}`,
          align: "center",
          size: "xs",
          color: "#888888",
        },
        { type: "separator", margin: "md" },
        {
          type: "box",
          layout: "horizontal",
          margin: "md",
          contents: [
            { type: "text", text: "ยอดชำระ", size: "sm", color: "#666666" },
            {
              type: "text",
              text: `฿${params.orderTotal.toLocaleString("th-TH")}`,
              size: "sm",
              weight: "bold",
              align: "end",
            },
          ],
        },
        {
          type: "box",
          layout: "horizontal",
          contents: [
            { type: "text", text: "คิวก่อนหน้า", size: "sm", color: "#666666" },
            {
              type: "text",
              text: `${params.ordersAhead} คิว (ประมาณ ${params.estWaitMinutes} นาที)`,
              size: "sm",
              align: "end",
            },
          ],
        },
      ],
    },
  };

  const messages: LineMessagePayload[] = [
    {
      type: "flex",
      altText: `คิวที่ A-${params.queueNumber} - ยืนยันคำสั่งซื้อ #${params.orderNumber}`,
      contents: flexBubble,
    },
  ];

  if (params.pointsAwarded && params.pointsAwarded.delta > 0) {
    messages.push({
      type: "text",
      text: `🎁 คุณได้รับ +${params.pointsAwarded.delta} แต้มสะสม! (คงเหลือ ${params.pointsAwarded.balance} แต้ม — พิมพ์ "สะสมแต้ม" เพื่อดูบัตรสมาชิก)`,
    });
  }

  return pushLineMessages(params.lineUserId, params.branchId, messages);
}

export async function sendSlipManualReviewLineNotice(params: {
  lineUserId: string | null | undefined;
  branchId: string | null | undefined;
  orderNumber: string;
  orderTotal: number;
  reason: string;
}): Promise<LineNotificationOutcome> {
  const text = [
    `📩 ได้รับสลิปสำหรับออเดอร์ #${params.orderNumber} แล้วครับ`,
    `ยอดสั่งซื้อ: ฿${params.orderTotal.toLocaleString("th-TH")}`,
    `สถานะ: รอแอดมินตรวจสอบสลิป`,
    `หมายเหตุ: ${params.reason}`,
    `เมื่อร้านยืนยันแล้ว ระบบจะแจ้งเลขคิวให้ทราบทาง LINE ทันทีครับ`,
  ].join("\n");

  return pushLineMessages(params.lineUserId, params.branchId, [{ type: "text", text }]);
}
