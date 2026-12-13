"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Search, Tag, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ProductPromoSummary {
  id: string;
  name: string;
  price: number;
  promotionPrice: number | null;
  promotionStart: string | null;
  promotionEnd: string | null;
}

interface PromotionProductLinkerProps {
  products: readonly ProductPromoSummary[];
  defaultStartDate?: string | null;
  defaultEndDate?: string | null;
}

function toDateInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

function formatThaiDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("th-TH", { day: "numeric", month: "short" });
}

export function PromotionProductLinker({
  products,
  defaultStartDate,
  defaultEndDate,
}: PromotionProductLinkerProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [promoPrice, setPromoPrice] = useState("30");
  const [startDate, setStartDate] = useState(toDateInput(defaultStartDate));
  const [endDate, setEndDate] = useState(toDateInput(defaultEndDate));
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? products.filter((p) => p.name.toLowerCase().includes(q)) : products;
  }, [products, query]);

  const toggle = (id: string): void => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const applyPrice = async (clear: boolean): Promise<void> => {
    if (selectedIds.length === 0) {
      toast.error("กรุณาเลือกเมนูอาหารอย่างน้อย 1 รายการ");
      return;
    }
    if (!clear && (!promoPrice.trim() || Number(promoPrice) < 0)) {
      toast.error("กรุณากรอกราคาพิเศษที่ถูกต้อง (เช่น 30)");
      return;
    }
    try {
      setSaving(true);
      const res = await fetch("/api/admin/promotions/apply-price", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productIds: selectedIds,
          promotionPrice: clear ? null : Number(promoPrice),
          promotionStart: clear ? null : startDate || null,
          promotionEnd: clear ? null : endDate || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; updatedCount?: number };
      if (!res.ok) {
        toast.error(data.error || "อัปเดตราคาพิเศษไม่สำเร็จ");
        return;
      }
      toast.success(
        clear
          ? `ยกเลิกราคาพิเศษ ${data.updatedCount ?? selectedIds.length} เมนูแล้ว`
          : `ตั้งราคาพิเศษ ฿${promoPrice} ให้ ${data.updatedCount ?? selectedIds.length} เมนูเรียบร้อย`
      );
      setSelectedIds([]);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow border border-orange-200 p-5 space-y-4">
      <div>
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Tag className="w-4 h-4 text-orange-600" />
          ตั้งราคาพิเศษให้เมนูที่เข้าร่วม (มีผลทั้งหน้าเว็บ + LINE Chatbot)
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          เลือกเมนูที่ต้องการลดราคา แล้วกำหนดราคาพิเศษและช่วงวันที่ เมื่อพ้นวันสิ้นสุดระบบจะกลับเป็นราคาปกติอัตโนมัติ
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-orange-50/60 p-3 rounded-lg border border-orange-100">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">ราคาพิเศษ (บาท)</label>
          <input
            type="number"
            min="0"
            step="any"
            value={promoPrice}
            onChange={(e) => setPromoPrice(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            placeholder="เช่น 30"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">วันเริ่ม</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">วันสิ้นสุด</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ค้นหาชื่อเมนูอาหาร..."
          className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
        />
      </div>

      <div className="max-h-60 overflow-y-auto border rounded-lg divide-y">
        {filtered.map((p) => {
          const checked = selectedIds.includes(p.id);
          return (
            <label
              key={p.id}
              className={`flex items-center justify-between gap-3 px-3 py-2.5 text-sm cursor-pointer hover:bg-slate-50 ${
                checked ? "bg-orange-50/70" : ""
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <input type="checkbox" checked={checked} onChange={() => toggle(p.id)} />
                <span className="font-medium text-slate-800 truncate">{p.name}</span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0 text-xs">
                <span className="text-slate-500">ปกติ ฿{p.price}</span>
                {p.promotionPrice !== null && (
                  <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 font-bold">
                    โปร ฿{p.promotionPrice}
                    {p.promotionStart || p.promotionEnd
                      ? ` (${formatThaiDate(p.promotionStart)}–${formatThaiDate(p.promotionEnd)})`
                      : ""}
                  </span>
                )}
              </div>
            </label>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-xs text-slate-500">เลือกแล้ว {selectedIds.length} เมนู</span>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" disabled={saving || selectedIds.length === 0} onClick={() => applyPrice(true)}>
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> ยกเลิกราคาพิเศษ
          </Button>
          <Button type="button" size="sm" disabled={saving || selectedIds.length === 0} onClick={() => applyPrice(false)} className="bg-orange-600 hover:bg-orange-700 text-white">
            <Tag className="w-3.5 h-3.5 mr-1.5" /> {saving ? "กำลังบันทึก..." : "ตั้งราคาพิเศษให้เมนูที่เลือก"}
          </Button>
        </div>
      </div>
    </div>
  );
}
