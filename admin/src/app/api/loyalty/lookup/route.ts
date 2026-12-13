import { NextResponse } from "next/server";
import { getCustomerLoyaltyByPhone } from "@/lib/loyalty-service";

interface LookupBody {
  phone?: unknown;
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const body = (await req.json()) as LookupBody;
    const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
    const digits = rawPhone.replace(/\D/g, "");

    if (digits.length < 9 || digits.length > 15) {
      return NextResponse.json(
        { error: "กรุณากรอกเบอร์โทรศัพท์ 9-10 หลักให้ถูกต้อง" },
        { status: 400 }
      );
    }

    const record = await getCustomerLoyaltyByPhone(digits);
    if (!record) {
      return NextResponse.json(
        { error: "ไม่พบข้อมูลสมาชิกจากเบอร์โทรศัพท์นี้ กรุณาลองเข้าผ่านแชท LINE พิมพ์ 'สะสมแต้ม'" },
        { status: 404 }
      );
    }

    return NextResponse.json({ loyalty: record });
  } catch (error: unknown) {
    console.error("[api/loyalty/lookup] Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถตรวจสอบแต้มสะสมได้ในขณะนี้" },
      { status: 500 }
    );
  }
}
