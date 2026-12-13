"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Edit, ExternalLink, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPromotionStatus, type PromotionDTO, type PromotionStatus } from "@/lib/promotion-rules";
import { LinePromotionSendDialog, type BranchOption } from "./LinePromotionSendDialog";

interface PromotionListClientProps {
  promotions: readonly PromotionDTO[];
  branches: readonly BranchOption[];
}

const STATUS_BADGE: Record<PromotionStatus, { label: string; className: string }> = {
  ACTIVE: { label: "กำลังแสดง", className: "bg-emerald-100 text-emerald-800" },
  SCHEDULED: { label: "รอเริ่ม", className: "bg-blue-100 text-blue-800" },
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
    if (selectedIds.length === promotions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(promotions.map((p) => p.id));
    }
  };

  const selectedPromotions = promotions.filter((p) => selectedIds.includes(p.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">จัดการโปรโมชัน (Promotions)</h1>
          <p className="text-sm text-slate-500">
            สร้างการ์ดโปรโมชันแสดงบนหน้าเว็บ และเลือกการ์ดเพื่อส่งเป็น LINE Image/Flex Carousel
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/promotions" target="_blank">
            <Button variant="outline" size="sm">
              <ExternalLink className="w-4 h-4 mr-1.5" /> ดูหน้าโปรโมชันลูกค้า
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
              <Plus className="w-4 h-4 mr-1.5" /> เพิ่มโปรโมชัน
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
              <th className="px-4 py-3">รูปการ์ด</th>
              <th className="px-4 py-3">แคมเปญ / ปุ่ม</th>
              <th className="px-4 py-3">ช่วงเวลา</th>
              <th className="px-4 py-3">สถานะ</th>
              <th className="px-4 py-3">ลำดับ</th>
              <th className="px-4 py-3 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {promotions.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                  ยังไม่มีโปรโมชัน กด &quot;เพิ่มโปรโมชัน&quot; เพื่อสร้างการ์ดแรกได้เลย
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
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelect(promo.id)}
                        aria-label={`เลือก ${promo.title}`}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative w-16 h-16 rounded-lg overflow-hidden border bg-slate-100">
                        <Image src={promo.imageUrl} alt={promo.title} fill className="object-cover" />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{promo.title}</div>
                      {promo.badgeText && (
                        <span className="inline-block text-[11px] font-bold text-orange-600 mr-2">
                          [{promo.badgeText}]
                        </span>
                      )}
                      <span className="text-xs text-slate-500">
                        ปุ่ม: {promo.actionLabel} → {promo.actionUrl || "/promotions"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {formatDate(promo.startDate)} – {formatDate(promo.endDate)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${badge.className}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{promo.sortOrder}</td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/admin/promotions/${promo.id}`}>
                        <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800">
                          <Edit className="w-4 h-4" />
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
