import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parsePromotionPriceFields } from "@/lib/product-pricing";

interface ApplyPriceBody {
  productIds: string[];
  promotionPrice: unknown;
  promotionStart: unknown;
  promotionEnd: unknown;
}

function parseBody(raw: unknown): ApplyPriceBody | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.productIds)) return null;
  const productIds = obj.productIds.filter(
    (id): id is string => typeof id === "string" && id.trim().length > 0
  );
  if (productIds.length === 0) return null;

  return {
    productIds,
    promotionPrice: obj.promotionPrice,
    promotionStart: obj.promotionStart,
    promotionEnd: obj.promotionEnd,
  };
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawBody: unknown = await req.json().catch(() => null);
    const parsedBody = parseBody(rawBody);
    if (!parsedBody) {
      return NextResponse.json({ error: "กรุณาเลือกสินค้าอย่างน้อย 1 เมนู" }, { status: 400 });
    }

    const parsedFields = parsePromotionPriceFields({
      promotionPrice: parsedBody.promotionPrice,
      promotionStart: parsedBody.promotionStart,
      promotionEnd: parsedBody.promotionEnd,
    });
    if (!parsedFields.ok) {
      return NextResponse.json({ error: parsedFields.error }, { status: 400 });
    }

    const result = await prisma.product.updateMany({
      where: { id: { in: parsedBody.productIds } },
      data: {
        promotionPrice: parsedFields.data.promotionPrice,
        promotionStart: parsedFields.data.promotionStart,
        promotionEnd: parsedFields.data.promotionEnd,
      },
    });

    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/promotions");
    revalidatePath("/admin/products");
    revalidatePath("/admin/promotions");

    return NextResponse.json({ ok: true, updatedCount: result.count });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to apply promotion price";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
