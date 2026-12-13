"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { PromotionDTO } from "@/lib/promotion-rules";
import type { BranchOption } from "./LinePromotionSendDialog";
import { PromotionImageField } from "./PromotionImageField";

interface PromotionFormProps {
  initialData?: PromotionDTO | null;
  branches: readonly BranchOption[];
}

function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export function PromotionForm({ initialData = null, branches }: PromotionFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    title: initialData?.title ?? "",
    subtitle: initialData?.subtitle ?? "",
    badgeText: initialData?.badgeText ?? "",
    description: initialData?.description ?? "",
    imageUrl: initialData?.imageUrl ?? "",
    actionLabel: initialData?.actionLabel ?? "คลิก",
    actionUrl: initialData?.actionUrl ?? "/products",
    startDate: toDateInputValue(initialData?.startDate),
    endDate: toDateInputValue(initialData?.endDate),
    isActive: initialData?.isActive ?? true,
    sortOrder: initialData?.sortOrder ?? 0,
    branchId: initialData?.branchId ?? "",
  });

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!form.title.trim()) return void toast.error("กรุณาระบุชื่อโปรโมชัน");
    if (!form.imageUrl.trim()) return void toast.error("กรุณาอัปโหลดรูปภาพโปรโมชัน");

    try {
      setLoading(true);
      const url = initialData ? `/api/admin/promotions/${initialData.id}` : "/api/admin/promotions";
      const method = initialData ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          startDate: form.startDate ? `${form.startDate}T00:00:00.000Z` : null,
          endDate: form.endDate ? `${form.endDate}T23:59:59.000Z` : null,
          branchId: form.branchId || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "บันทึกข้อมูลไม่สำเร็จ");
        setLoading(false);
        return;
      }
      toast.success(initialData ? "แก้ไขโปรโมชันเรียบร้อย" : "สร้างโปรโมชันเรียบร้อย");
      router.push("/admin/promotions");
      router.refresh();
    } catch {
      toast.error("เกิดข้อผิดพลาดในการบันทึกข้อมูล");
      setLoading(false);
    }
  };

  const handleDelete = async (): Promise<void> => {
    if (!initialData || !window.confirm("ยืนยันลบโปรโมชันนี้?")) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/promotions/${initialData.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("ลบโปรโมชันเรียบร้อย");
      router.push("/admin/promotions");
      router.refresh();
    } catch {
      toast.error("ลบโปรโมชันไม่สำเร็จ");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl bg-white p-6 rounded-xl shadow border border-slate-200">
      <PromotionImageField
        imageUrl={form.imageUrl}
        onChange={(url) => setForm((prev) => ({ ...prev, imageUrl: url }))}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">ชื่อโปรโมชัน (Title) *</label>
          <input type="text" className="w-full p-2 border rounded-lg text-sm" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="เช่น ซื้อ 3 แถม 1 ลดเพิ่ม 10%" required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">ป้ายกำกับ (Badge)</label>
          <input type="text" className="w-full p-2 border rounded-lg text-sm" value={form.badgeText} onChange={(e) => setForm({ ...form, badgeText: e.target.value })} placeholder="เช่น HOT DEAL / จำนวนจำกัด" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">คำโปรยรอง (Subtitle)</label>
        <input type="text" className="w-full p-2 border rounded-lg text-sm" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} placeholder="เช่น เฉพาะสั่งผ่าน LINE หรือหน้าเว็บ" />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">รายละเอียดโปรโมชัน (Description)</label>
        <textarea className="w-full p-2 border rounded-lg text-sm" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="เงื่อนไขและรายละเอียดโปรโมชัน..." />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">ข้อความปุ่ม (LINE Image Carousel ≤ 12 ตัวอักษร)</label>
          <input type="text" className="w-full p-2 border rounded-lg text-sm" value={form.actionLabel} onChange={(e) => setForm({ ...form, actionLabel: e.target.value })} placeholder="คลิก" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">ลิงก์ปลายทาง (Action URL)</label>
          <input type="text" className="w-full p-2 border rounded-lg text-sm" value={form.actionUrl} onChange={(e) => setForm({ ...form, actionUrl: e.target.value })} placeholder="/products หรือ https://..." />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">วันที่เริ่ม</label>
          <input type="date" className="w-full p-2 border rounded-lg text-sm" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">วันสิ้นสุด</label>
          <input type="date" className="w-full p-2 border rounded-lg text-sm" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">สาขา (ตัวเลือก)</label>
          <select className="w-full p-2 border rounded-lg text-sm" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
            <option value="">ทุกสาขา</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6 pt-1">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
          เปิดใช้งาน (Active)
        </label>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">ลำดับแสดงผล</label>
          <input type="number" className="w-20 p-1.5 border rounded-lg text-sm" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number.parseInt(e.target.value, 10) || 0 })} />
        </div>
      </div>

      <div className="flex justify-between pt-4 border-t">
        {initialData ? (
          <button type="button" onClick={handleDelete} disabled={loading} className="px-4 py-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg text-sm font-medium">
            ลบโปรโมชัน
          </button>
        ) : <div />}
        <div className="flex gap-2">
          <button type="button" onClick={() => router.push("/admin/promotions")} className="px-4 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium">
            ยกเลิก
          </button>
          <button type="submit" disabled={loading} className="px-6 py-2 text-white bg-orange-600 hover:bg-orange-700 rounded-lg text-sm font-semibold">
            {loading ? "กำลังบันทึก..." : "บันทึกโปรโมชัน"}
          </button>
        </div>
      </div>
    </form>
  );
}
