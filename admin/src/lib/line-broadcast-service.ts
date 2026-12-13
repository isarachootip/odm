import { prisma } from "@/lib/prisma";
import type { LinePromotionMessage } from "@/lib/line-promotion-types";

export type LineDeliveryMode = "broadcast" | "push";

export interface SendLinePromotionParams {
  branchId: string | null;
  mode: LineDeliveryMode;
  testLineUserId?: string;
  message: LinePromotionMessage;
}

export interface SendLinePromotionResult {
  ok: boolean;
  error?: string;
  channelName?: string;
}

async function resolveLineChannelToken(
  branchId: string | null
): Promise<{ token: string | null; channelName: string }> {
  if (branchId) {
    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      select: { name: true, lineChannelAccessToken: true },
    });
    if (branch?.lineChannelAccessToken?.trim()) {
      return {
        token: branch.lineChannelAccessToken.trim(),
        channelName: branch.name,
      };
    }
  }

  const fallback = process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim() || null;
  return { token: fallback, channelName: "Default LINE OA (.env)" };
}

export async function sendLinePromotionMessage(
  params: SendLinePromotionParams
): Promise<SendLinePromotionResult> {
  const { token, channelName } = await resolveLineChannelToken(params.branchId);
  if (!token) {
    return {
      ok: false,
      error: "ไม่พบ LINE Channel Access Token สำหรับสาขาที่เลือกหรือใน .env",
    };
  }

  const isPush = params.mode === "push";
  const targetUserId = params.testLineUserId?.trim();
  if (isPush && !targetUserId) {
    return { ok: false, error: "กรุณาระบุ LINE User ID สำหรับการส่งทดสอบ" };
  }

  const endpoint = isPush
    ? "https://api.line.me/v2/bot/message/push"
    : "https://api.line.me/v2/bot/message/broadcast";

  const payload = isPush
    ? { to: targetUserId, messages: [params.message] }
    : { messages: [params.message] };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      return {
        ok: false,
        error: `LINE API ส่งไม่สำเร็จ (${response.status}): ${bodyText.slice(0, 300)}`,
      };
    }

    return { ok: true, channelName };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Network error";
    return { ok: false, error: `ไม่สามารถเชื่อมต่อ LINE API ได้: ${msg}` };
  }
}
