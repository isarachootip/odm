import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { restorePromotion } from "@/lib/promotion-lifecycle-service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_req: Request, context: RouteContext): Promise<NextResponse> {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    const restored = await restorePromotion(id);
    if (!restored) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/promotions");
    revalidatePath(`/promotions/${id}`);
    revalidatePath("/admin/promotions");
    return NextResponse.json({ ok: true, promotion: restored });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to restore promotion";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
