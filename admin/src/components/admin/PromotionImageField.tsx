"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";

interface PromotionImageFieldProps {
  imageUrl: string;
  onChange: (url: string) => void;
}

export function PromotionImageField({ imageUrl, onChange }: PromotionImageFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/promotion", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        toast.error(data.error || "อัปโหลดรูปภาพไม่สำเร็จ");
        return;
      }
      onChange(data.url);
      toast.success("อัปโหลดรูปภาพสำเร็จ");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="block text-sm font-semibold mb-2">
        รูปภาพการ์ดโปรโมชัน (แนะนำ 1:1 สำหรับ LINE Carousel) *
      </label>
      <div className="flex flex-wrap gap-4 items-center">
        <div className="relative w-32 h-32 bg-slate-100 rounded-xl overflow-hidden border">
          {imageUrl ? (
            <Image src={imageUrl} alt="Promotion preview" fill className="object-cover" />
          ) : (
            <div className="flex items-center justify-center w-full h-full text-slate-400 text-xs">
              ไม่มีรูป
            </div>
          )}
        </div>
        <div className="flex-1 space-y-2 min-w-[200px]">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-4 py-2 bg-slate-100 border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-200"
          >
            {uploading ? "กำลังอัปโหลด..." : "อัปโหลดรูปภาพ"}
          </button>
          <input
            type="text"
            className="w-full p-2 border rounded-lg text-xs"
            value={imageUrl}
            onChange={(e) => onChange(e.target.value)}
            placeholder="หรือวาง URL รูปภาพ https://..."
          />
        </div>
      </div>
    </div>
  );
}
