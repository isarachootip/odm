import { NextResponse } from "next/server";
import { auth } from "@/auth";
import path from "path";
import fs from "fs/promises";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const form = await request.formData();
    const entry = form.get("file");
    if (!(entry instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (entry.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json({ error: "ขนาดไฟล์ต้องไม่เกิน 5MB" }, { status: 400 });
    }

    if (!entry.type.startsWith("image/")) {
      return NextResponse.json({ error: "รองรับเฉพาะไฟล์รูปภาพเท่านั้น" }, { status: 400 });
    }

    const ext = path.extname(entry.name) || ".jpg";
    const baseName = path.basename(entry.name, ext).replace(/[^a-zA-Z0-9]/g, "_").slice(0, 40) || "promo";
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const fileName = `${baseName}_${randomSuffix}${ext}`;

    const bytes = await entry.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadDir = path.join(process.cwd(), "public", "uploads", "promotions");
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, fileName), buffer);

    return NextResponse.json({ url: `/api/uploads/promotions/${fileName}` });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
