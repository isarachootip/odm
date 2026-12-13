import fs from "fs/promises";
import path from "path";
import sharp from "sharp";

const MAX_SLIP_BYTES = 8 * 1024 * 1024;

export interface SavedSlipFile {
  originalBuffer: Buffer;
  compressedBuffer: Buffer;
  fileUrl: string;
  fileName: string;
  mimeType: string;
}

export async function saveUploadedSlip(
  orderId: string,
  file: File
): Promise<{ ok: true; data: SavedSlipFile } | { ok: false; error: string }> {
  if (!file || file.size === 0) {
    return { ok: false, error: "กรุณาเลือกไฟล์ภาพสลิปก่อนกดยืนยัน" };
  }

  if (file.size > MAX_SLIP_BYTES) {
    return { ok: false, error: "ไฟล์มีขนาดใหญ่เกิน 8 MB กรุณาลดขนาดภาพแล้วลองใหม่" };
  }

  if (file.type && !file.type.startsWith("image/")) {
    return { ok: false, error: "รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG, WEBP) เท่านั้น" };
  }

  const originalBuffer: Buffer = Buffer.from(await file.arrayBuffer());
  const safeOrderId = orderId.replace(/[^a-zA-Z0-9_-]/g, "");
  const storedFileName = `${safeOrderId}-${Date.now()}.jpg`;

  let compressedBuffer: Buffer = originalBuffer;
  try {
    compressedBuffer = await sharp(originalBuffer)
      .rotate()
      .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  } catch (err: unknown) {
    console.warn("Sharp compression skipped, using original buffer:", err);
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", "slips");
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, storedFileName), compressedBuffer);

  return {
    ok: true,
    data: {
      originalBuffer,
      compressedBuffer,
      fileUrl: `/api/uploads/slips/${storedFileName}`,
      fileName: file.name || storedFileName,
      mimeType: "image/jpeg",
    },
  };
}
