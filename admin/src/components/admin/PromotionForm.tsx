"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { PromotionDTO } from "@/lib/promotion-rules";
import type { BranchOption } from "./LinePromotionSendDialog";
import { PromotionImageField } from "./PromotionImageField";
import { PromotionScheduleFields } from "./PromotionScheduleFields";
import {
  PromotionSkuEditor,
  type CampaignSkuRow,
  type SkuProductOption,
} from "./PromotionSkuEditor";

interface PromotionFormProps {
  initialData?: PromotionDTO | null;
  branches: readonly BranchOption[];
  products: readonly SkuProductOption[];
}

function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export function PromotionForm({ initialData = null, branches, products }: PromotionFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [skuItems, setSkuItems] = useState<CampaignSkuRow[]>(
    () => initialData?.items?.map((i) => ({ productId: i.productId, promoPrice: i.promoPrice })) ?? []
  );

  const [form, setForm] = useState({
    title: initialData?.title ?? "",
    subtitle: initialData?.subtitle ?? "",
    badgeText: initialData?.badgeText ?? "โปรโมชั่นเปิดร้าน!",
    bannerTitle: initialData?.bannerTitle ?? "สั่งอาหารล่วงหน้าผ่าน LINE",
    description: initialData?.description ?? "",
    footerText: initialData?.footerText ?? "สั่งล่วงหน้า สะดวก รวดเร็ว พร้อมรับทันที!",
    lineOrderUrl: initialData?.lineOrderUrl ?? "https://lin.ee/zHNI1PO",
    imageUrl: initialData?.imageUrl ?? "",
    actionLabel: initialData?.actionLabel ?? "ดูโปรโมชัน",
    actionUrl: initialData?.actionUrl ?? "",
    startDate: toDateInputValue(initialData?.startDate),
    endDate: toDateInputValue(initialData?.endDate),
    isActive: initialData?.isActive ?? true,
    sortOrder: initialData?.sortOrder ?? 0,
    branchId: initialData?.branchId ?? "",
  });

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!form.title.trim()) return void toast.error("กรุณาระบุชื่อแคมเปญ");
    if (!form.imageUrl.trim()) return void toast.error("กรุณาอัปโหลดรูปภาพแคมเปญ");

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
          items: skuItems.map((item, idx) => ({ ...item, sortOrder: idx })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "บันทึกข้อมูลไม่สำเร็จ");
        setLoading(false);
        return;
      }
      toast.success(initialData ? "บันทึกแคมเปญและอัปเดตราคา SKU เรียบร้อย" : "สร้างแคมเปญเรียบร้อย");
      router.push("/admin/promotions");
      router.refresh();
    } catch {
      toast.error("เกิดข้อผิดพลาดในการบันทึกข้อมูล");
      setLoading(false);
    }
  };

  const handleArchiveOrRestore = async (): Promise<void> => {
    if (!initialData) return;
    const isArchived = Boolean(initialData.archivedAt);
    if (!isArchived && !window.confirm("ยืนยันยกเลิกและย้ายแคมเปญนี้ไปที่ประวัติโปรโมชัน? (สามารถกู้คืนได้ภายหลัง)")) {
      return;
    }
    try {
      setLoading(true);
      const res = await fetch(
        isArchived ? `/api/admin/promotions/${initialData.id}/restore` : `/api/admin/promotions/${initialData.id}`,
        { method: isArchived ? "POST" : "DELETE" }
      );
      if (!res.ok) throw new Error("Action failed");
      toast.success(isArchived ? "กู้คืนแคมเปญกลับหน้าใช้งานเรียบร้อย" : "ย้ายแคมเปญไปที่ประวัติและเคลียร์ราคา SKU เรียบร้อย");
      router.push("/admin/promotions");
      router.refresh();
    } catch {
      toast.error(isArchived ? "กู้คืนแคมเปญไม่สำเร็จ" : "ย้ายแคมเปญไปประวัติไม่สำเร็จ");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-3xl bg-white p-6 rounded-xl shadow border border-slate-200">
      <PromotionImageField
        imageUrl={form.imageUrl}
        onChange={(url) => setForm((prev) => ({ ...prev, imageUrl: url }))}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">แถบหัวสีเขียว (Top Banner)</label>
          <input type="text" className="w-full p-2 border rounded-lg text-sm" value={form.bannerTitle} onChange={(e) => setForm({ ...form, bannerTitle: e.target.value })} placeholder="สั่งอาหารล่วงหน้าผ่าน LINE" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">ป้ายแดง (Red Badge)</label>
          <input type="text" className="w-full p-2 border rounded-lg text-sm" value={form.badgeText} onChange={(e) => setForm({ ...form, badgeText: e.target.value })} placeholder="โปรโมชั่นเปิดร้าน!" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">หัวข้อแคมเปญหลัก (Title) *</label>
          <input type="text" className="w-full p-2 border rounded-lg text-sm" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="โปรพิเศษเฉพาะ 2 เมนูนี้เท่านั้น!" required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">คำโปรยรอง (Subtitle)</label>
          <input type="text" className="w-full p-2 border rounded-lg text-sm" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} placeholder="เฉพาะวันที่ 14 และ 15 ราคาพิเศษ 30 บาท" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">รายละเอียดแคมเปญ (Description)</label>
        <textarea className="w-full p-2 border rounded-lg text-sm" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="เช่น จากปกติ 50 บาท • สั่งง่าย ไม่ต้องรอนาน" />
      </div>

      <PromotionSkuEditor products={products} items={skuItems} onChange={setSkuItems} />

      <PromotionScheduleFields
        values={form}
        branches={branches}
        onPatch={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
      />

      <div className="flex justify-between pt-4 border-t">
        {initialData ? (
          <button
            type="button"
            onClick={handleArchiveOrRestore}
            disabled={loading}
            className={
              initialData.archivedAt
                ? "px-4 py-2 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-sm font-medium"
                : "px-4 py-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg text-sm font-medium"
            }
          >
            {initialData.archivedAt ? "กู้คืนจากประวัติ" : "ยกเลิก / ย้ายไปประวัติ"}
          </button>
        ) : <div />}
        <div className="flex gap-2">
          <button type="button" onClick={() => router.push("/admin/promotions")} className="px-4 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium">ยกเลิก</button>
          <button type="submit" disabled={loading} className="px-6 py-2 text-white bg-orange-600 hover:bg-orange-700 rounded-lg text-sm font-semibold">{loading ? "กำลังบันทึก..." : "บันทึกแคมเปญ"}</button>
        </div>
      </div>
    </form>
  );
}
