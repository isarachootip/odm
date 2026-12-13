"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { Copy, Edit, ExternalLink, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPromotionStatus, type PromotionDTO, type PromotionStatus } from "@/lib/promotion-rules";
import { LinePromotionSendDialog, type BranchOption } from "./LinePromotionSendDialog";

interface PromotionListClientProps {
  promotions: readonly PromotionDTO[];
  branches: readonly BranchOption[];
}

const STATUS_BADGE: Record<PromotionStatus, { label: string; className: string }> = {
  ACTIVE: { label: "กำลังแสดง", className: "bg-emerald-100 text-emerald-800" },
  SCHEDULED: { label: "รอเริ่ม (แสดงบนเว็บแล้ว)", className: "bg-blue-100 text-blue-800" },
  EXPIRED: { label: "หมดเขต", className: "bg-amber-100 text-amber-800" },
  INACTIVE: { label: "ปิดใช้งาน", className: "bg-slate-100 text-slate-600" },
};

function formatDate(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "-"
    : d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" });
}

export function PromotionListClient({ promotions, branches }: PromotionListClientProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);

  const toggleSelect = (id: string): void => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = (): void => {
    setSelectedIds(selectedIds.length === promotions.length ? [] : promotions.map((p) => p.id));
  };

  const copyCampaignLink = async (id: string): Promise<void> => {
    const fullUrl = `${window.location.origin}/promotions/${id}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      toast.success(`คัดลอกลิงก์แคมเปญแล้ว: ${fullUrl}`);
    } catch {
      toast.info(fullUrl);
    }
  };

  const selectedPromotions = promotions.filter((p) => selectedIds.includes(p.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">จัดการแคมเปญโปรโมชัน (Campaigns)</h1>
          <p className="text-sm text-slate-500">
            สร้างหน้าแคมเปญ + ผูก SKU ราคาพิเศษ + คัดลอกลิงก์ไปแปะ LINE หรือส่งเป็น LINE Carousel
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/promotions" target="_blank">
            <Button variant="outline" size="sm">
              <ExternalLink className="w-4 h-4 mr-1.5" /> ดูหน้ารวมโปรโมชัน
            </Button>
          </Link>
          <Button
            type="button"
            disabled={selectedPromotions.length === 0}
            onClick={() => setDialogOpen(true)}
            className="bg-[#06C755] hover:bg-[#05b34c] text-white"
          >
            <Send className="w-4 h-4 mr-1.5" />
            ส่งไป LINE OA ({selectedPromotions.length})
          </Button>
          <Link href="/admin/promotions/new">
            <Button className="bg-orange-600 hover:bg-orange-700 text-white">
              <Plus className="w-4 h-4 mr-1.5" /> สร้างแคมเปญใหม่
            </Button>
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-700 border-b">
            <tr>
              <th className="px-4 py-3 w-10">
                <input
                  type="checkbox"
                  checked={promotions.length > 0 && selectedIds.length === promotions.length}
                  onChange={toggleSelectAll}
                  aria-label="เลือกทั้งหมด"
                />
              </th>
              <th className="px-4 py-3">รูป</th>
              <th className="px-4 py-3">แคมเปญ &amp; เมนู (SKU)</th>
              <th className="px-4 py-3">ลิงก์แคมเปญ</th>
              <th className="px-4 py-3">ช่วงเวลา</th>
              <th className="px-4 py-3">สถานะ</th>
              <th className="px-4 py-3 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {promotions.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                  ยังไม่มีแคมเปญ กด &quot;สร้างแคมเปญใหม่&quot; เพื่อสร้างและผูก SKU ได้เลย
                </td>
              </tr>
            ) : (
              promotions.map((promo) => {
                const status = getPromotionStatus(promo);
                const badge = STATUS_BADGE[status];
                const checked = selectedIds.includes(promo.id);
                return (
                  <tr key={promo.id} className={`border-b hover:bg-slate-50 ${checked ? "bg-emerald-50/40" : ""}`}>
                    <td className="px-4 py-3">
                      <input type="checkbox" checked={checked} onChange={() => toggleSelect(promo.id)} aria-label={`เลือก ${promo.title}`} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative w-14 h-14 rounded-lg overflow-hidden border bg-slate-100">
                        <Image src={promo.imageUrl} alt={promo.title} fill className="object-cover" />
                      </div>
                    </td>
                    <td className="px-4 py-3 space-y-1">
                      <div className="font-semibold text-slate-900">{promo.title}</div>
                      {promo.badgeText && (
                        <span className="inline-block text-[11px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                          {promo.badgeText}
                        </span>
                      )}
                      {promo.items.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {promo.items.map((item, i) => (
                            <span key={item.id} className="text-[11px] bg-orange-50 text-orange-800 border border-orange-200 px-2 py-0.5 rounded-md font-medium">
                              {i + 1}. {item.productName} ฿{item.promoPrice}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyCampaignLink(promo.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700"
                        >
                          <Copy className="w-3.5 h-3.5" /> คัดลอกลิงก์
                        </button>
                        <Link
                          href={`/promotions/${promo.id}`}
                          target="_blank"
                          className="p-1.5 rounded-md text-orange-600 hover:bg-orange-50"
                          title="เปิดดูหน้าแคมเปญ"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {formatDate(promo.startDate)} – {formatDate(promo.endDate)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${badge.className}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/admin/promotions/${promo.id}`}>
                        <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800">
                          <Edit className="w-4 h-4 mr-1" /> แก้ไข / SKU
                        </Button>
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <LinePromotionSendDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        selectedPromotions={selectedPromotions}
        branches={branches}
      />
    </div>
  );
}
