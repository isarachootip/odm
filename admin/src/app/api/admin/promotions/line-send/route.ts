import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPromotionsByIds } from "@/lib/promotion-service";
import { buildLinePromotionMessage } from "@/lib/line-promotion-builder";
import type { LinePromotionFormat } from "@/lib/line-promotion-types";
import {
  sendLinePromotionMessage,
  type LineDeliveryMode,
} from "@/lib/line-broadcast-service";

interface LineSendRequestBody {
  promotionIds: string[];
  format: LinePromotionFormat;
  mode: LineDeliveryMode;
  branchId: string | null;
  testLineUserId?: string;
  altText?: string;
  publicBaseUrl?: string;
}

function parseLineSendBody(raw: unknown): LineSendRequestBody | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.promotionIds)) return null;

  const promotionIds = obj.promotionIds.filter(
    (id): id is string => typeof id === "string" && id.trim().length > 0
  );
  if (promotionIds.length === 0) return null;

  const format: LinePromotionFormat =
    obj.format === "flex_carousel" ? "flex_carousel" : "image_carousel";
  const mode: LineDeliveryMode = obj.mode === "push" ? "push" : "broadcast";
  const branchId = typeof obj.branchId === "string" && obj.branchId.trim() ? obj.branchId.trim() : null;
  const testLineUserId = typeof obj.testLineUserId === "string" ? obj.testLineUserId.trim() : undefined;
  const altText = typeof obj.altText === "string" && obj.altText.trim() ? obj.altText.trim() : undefined;
  const publicBaseUrl =
    typeof obj.publicBaseUrl === "string" && obj.publicBaseUrl.trim()
      ? obj.publicBaseUrl.trim()
      : undefined;

  return { promotionIds, format, mode, branchId, testLineUserId, altText, publicBaseUrl };
}

function resolveBaseUrl(req: Request, override?: string): string {
  if (override) return override;
  const envUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL;
  if (envUrl && envUrl.startsWith("https://")) return envUrl;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  const proto = req.headers.get("x-forwarded-proto") || "https";
  return host ? `${proto}://${host}` : "";
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawBody: unknown = await req.json().catch(() => null);
    const parsed = parseLineSendBody(rawBody);
    if (!parsed) {
      return NextResponse.json({ error: "ข้อมูลคำขอไม่ถูกต้อง กรุณาเลือกโปรโมชันอย่างน้อย 1 รายการ" }, { status: 400 });
    }

    const promotions = await getPromotionsByIds(parsed.promotionIds);
    if (promotions.length === 0) {
      return NextResponse.json({ error: "ไม่พบโปรโมชันที่เลือก" }, { status: 404 });
    }

    const baseUrl = resolveBaseUrl(req, parsed.publicBaseUrl);
    const built = buildLinePromotionMessage(parsed.format, promotions, baseUrl, parsed.altText);
    if (!built.ok) {
      return NextResponse.json({ error: built.error }, { status: 400 });
    }

    const sent = await sendLinePromotionMessage({
      branchId: parsed.branchId,
      mode: parsed.mode,
      testLineUserId: parsed.testLineUserId,
      message: built.message,
    });

    if (!sent.ok) {
      return NextResponse.json({ error: sent.error }, { status: 502 });
    }

    return NextResponse.json({
      ok: true,
      cardCount: promotions.length,
      format: parsed.format,
      mode: parsed.mode,
      channelName: sent.channelName,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to send LINE promotion";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
