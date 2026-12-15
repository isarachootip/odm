import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { parseShopConfigPayload, normalizeBranchId } from "@/lib/shop-config-normalizer";
import {
  deleteBranchShopConfig,
  getEffectiveShopConfig,
  upsertBranchShopConfig,
} from "@/lib/shop-config-service";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: unknown = await request.json();
    const parsed = parseShopConfigPayload(body);
    const saved = await upsertBranchShopConfig(parsed.branchId, parsed.data);

    return NextResponse.json({ success: true, config: saved });
  } catch (error: unknown) {
    console.error("ShopConfig save error:", error);
    const message = error instanceof Error ? error.message : "Failed to save";
    const status = message.startsWith("Invalid") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const rawBranchId = searchParams.get("branchId");
    const branchCode = searchParams.get("branchCode");
    const includeMeta = searchParams.get("meta") === "1";

    const hasExplicitSelector = rawBranchId !== null || branchCode !== null;
    const result = await getEffectiveShopConfig({
      branchId: rawBranchId,
      branchCode,
      useStorefrontDefault: !hasExplicitSelector,
    });

    if (includeMeta) {
      return NextResponse.json(result);
    }

    return NextResponse.json(result.config);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request): Promise<NextResponse> {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const branchId = normalizeBranchId(searchParams.get("branchId"));
    if (!branchId) {
      return NextResponse.json(
        { error: "กรุณาระบุ branchId ที่ต้องการรีเซ็ตกลับไปใช้ค่าเริ่มต้นกลาง" },
        { status: 400 }
      );
    }

    await deleteBranchShopConfig(branchId);
    const fallback = await getEffectiveShopConfig({ branchId });
    return NextResponse.json({ success: true, ...fallback });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to reset";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
