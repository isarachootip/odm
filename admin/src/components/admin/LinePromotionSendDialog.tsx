"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PromotionDTO } from "@/lib/promotion-rules";
import type { LinePromotionFormat } from "@/lib/line-promotion-types";
import { LinePromotionPreview } from "./LinePromotionPreview";

export interface BranchOption {
  id: string;
  name: string;
  code: string;
  hasLineToken: boolean;
}

interface LinePromotionSendDialogProps {
  open: boolean;
  onClose: () => void;
  selectedPromotions: readonly PromotionDTO[];
  branches: readonly BranchOption[];
}

export function LinePromotionSendDialog({
  open,
  onClose,
  selectedPromotions,
  branches,
}: LinePromotionSendDialogProps) {
  const [format, setFormat] = useState<LinePromotionFormat>("image_carousel");
  const [mode, setMode] = useState<"push" | "broadcast">("push");
  const [branchId, setBranchId] = useState<string>("");
  const [testLineUserId, setTestLineUserId] = useState<string>("");
  const [altText, setAltText] = useState<string>("โปรโมชันพิเศษสำหรับคุณ");
  const [sending, setSending] = useState<boolean>(false);

  if (!open) return null;

  const handleSend = async (): Promise<void> => {
    if (mode === "push" && !testLineUserId.trim()) {
      toast.error("กรุณากรอก LINE User ID สำหรับส่งทดสอบ");
      return;
    }
    if (
      mode === "broadcast" &&
      !window.confirm(
        `ยืนยันส่ง Broadcast โปรโมชัน ${selectedPromotions.length} การ์ด ไปยังเพื่อน LINE OA ทุกคนใช่หรือไม่?`
      )
    ) {
      return;
    }

    try {
      setSending(true);
      const res = await fetch("/api/admin/promotions/line-send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          promotionIds: selectedPromotions.map((p) => p.id),
          format,
          mode,
          branchId: branchId || null,
          testLineUserId: mode === "push" ? testLineUserId.trim() : undefined,
          altText,
          publicBaseUrl: window.location.origin.startsWith("https://")
            ? window.location.origin
            : undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; channelName?: string };
      if (!res.ok) {
        toast.error(data.error || "ส่งข้อความไม่สำเร็จ");
        return;
      }

      toast.success(
        mode === "broadcast"
          ? `ส่ง Broadcast สำเร็จผ่าน ${data.channelName ?? "LINE OA"}`
          : `ส่งทดสอบสำเร็จผ่าน ${data.channelName ?? "LINE OA"}`
      );
      onClose();
    } catch {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">ส่งการ์ดโปรโมชันเข้า LINE OA</h2>
            <p className="text-xs text-slate-500">เลือกไว้ {selectedPromotions.length} การ์ด</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setFormat("image_carousel")}
            className={`p-3 rounded-xl border text-left transition ${
              format === "image_carousel"
                ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600"
                : "border-slate-200 hover:bg-slate-50"
            }`}
          >
            <div className="text-sm font-bold text-slate-900">Image Carousel</div>
            <div className="text-xs text-slate-600">รูปเต็มใบ + ปุ่มโปร่งแสงด้านล่าง (สูงสุด 10 การ์ด)</div>
          </button>
          <button
            type="button"
            onClick={() => setFormat("flex_carousel")}
            className={`p-3 rounded-xl border text-left transition ${
              format === "flex_carousel"
                ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600"
                : "border-slate-200 hover:bg-slate-50"
            }`}
          >
            <div className="text-sm font-bold text-slate-900">Flex Carousel</div>
            <div className="text-xs text-slate-600">รูป + หัวข้อ + ปุ่มไม่ทับรูป (สูงสุด 12 การ์ด)</div>
          </button>
        </div>

        <LinePromotionPreview promotions={selectedPromotions} format={format} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ช่องทาง LINE OA (สาขา)</label>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
              <option value="">Default LINE OA (.env)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code}) {b.hasLineToken ? "✓" : "- ไม่มี Token"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ข้อความแจ้งเตือน (Alt Text)</label>
            <input
              type="text"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="โปรโมชันพิเศษสำหรับคุณ"
            />
          </div>
        </div>

        <div className="space-y-2 rounded-xl bg-slate-50 p-3 border border-slate-200">
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="radio" checked={mode === "push"} onChange={() => setMode("push")} />
              ส่งทดสอบ (1 คน)
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-red-700">
              <input type="radio" checked={mode === "broadcast"} onChange={() => setMode("broadcast")} />
              Broadcast ทุกคนใน LINE OA
            </label>
          </div>
          {mode === "push" && (
            <input
              type="text"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              value={testLineUserId}
              onChange={(e) => setTestLineUserId(e.target.value)}
              placeholder="ระบุ LINE User ID เช่น U1234567890abcdef..."
            />
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button type="button" variant="outline" onClick={onClose} disabled={sending}>
            ยกเลิก
          </Button>
          <Button
            type="button"
            onClick={handleSend}
            disabled={sending}
            className="bg-[#06C755] hover:bg-[#05b34c] text-white"
          >
            <Send className="w-4 h-4 mr-2" />
            {sending ? "กำลังส่ง..." : mode === "broadcast" ? "ยืนยัน Broadcast" : "ส่งทดสอบเข้า LINE"}
          </Button>
        </div>
      </div>
    </div>
  );
}
