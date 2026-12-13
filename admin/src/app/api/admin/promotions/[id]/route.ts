import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { validatePromotionInput } from "@/lib/promotion-rules";
import {
  getPromotionById,
  updatePromotion,
} from "@/lib/promotion-service";
import { archivePromotion } from "@/lib/promotion-lifecycle-service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, context: RouteContext): Promise<NextResponse> {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    const promotion = await getPromotionById(id);
    if (!promotion) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(promotion);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load promotion";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: Request, context: RouteContext): Promise<NextResponse> {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    const body: unknown = await req.json().catch(() => null);
    const validated = validatePromotionInput(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const updated = await updatePromotion(id, validated.data);
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/promotions");
    revalidatePath(`/promotions/${id}`);
    return NextResponse.json(updated);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update promotion";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, context: RouteContext): Promise<NextResponse> {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    const archived = await archivePromotion(id);
    if (!archived) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/promotions");
    revalidatePath(`/promotions/${id}`);
    revalidatePath("/admin/promotions");
    return NextResponse.json({ ok: true, promotion: archived });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to archive promotion";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
