import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { validatePromotionInput } from "@/lib/promotion-rules";
import { createPromotion, listAllPromotions } from "@/lib/promotion-service";

export async function GET(): Promise<NextResponse> {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const promotions = await listAllPromotions();
    return NextResponse.json(promotions);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load promotions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: unknown = await req.json().catch(() => null);
    const validated = validatePromotionInput(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const created = await createPromotion(validated.data);
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/promotions");
    return NextResponse.json(created, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create promotion";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
