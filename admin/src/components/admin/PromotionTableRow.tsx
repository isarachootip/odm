"use client";

import Link from "next/link";
import Image from "next/image";
import { Archive, Copy, Edit, ExternalLink, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPromotionStatus, type PromotionDTO, type PromotionStatus } from "@/lib/promotion-rules";

const STATUS_BADGE: Record<PromotionStatus, { label: string; className: string }> = {
  ACTIVE: { label: "กำลังแสดง", className: "bg-emerald-100 text-emerald-800" },
  SCHEDULED: { label: "รอเริ่ม (แสดงบนเว็บแล้ว)", className: "bg-blue-100 text-blue-800" },
  EXPIRED: { label: "หมดเขต", className: "bg-amber-100 text-amber-800" },
  INACTIVE: { label: "ปิดใช้งาน", className: "bg-slate-100 text-slate-600" },
  ARCHIVED: { label: "ยกเลิก / เก็บเข้าประวัติ", className: "bg-rose-100 text-rose-700" },
};

function formatDate(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "-"
    : d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" });
}

interface PromotionTableRowProps {
  promo: PromotionDTO;
  mode: "current" | "history";
  checked: boolean;
  busy: boolean;
  onToggleSelect: (id: string) => void;
  onCopyLink: (id: string) => void;
  onArchive: (promo: PromotionDTO) => void;
  onRestore: (promo: PromotionDTO) => void;
}

export function PromotionTableRow({
  promo,
  mode,
  checked,
  busy,
  onToggleSelect,
  onCopyLink,
  onArchive,
  onRestore,
}: PromotionTableRowProps) {
  const status = getPromotionStatus(promo);
  const badge = STATUS_BADGE[status];

  return (
    <tr className={`border-b hover:bg-slate-50 ${checked ? "bg-emerald-50/40" : ""}`}>
      {mode === "current" && (
        <td className="px-4 py-3">
          <input
            type="checkbox"
            checked={checked}
            onChange={() => onToggleSelect(promo.id)}
            aria-label={`เลือก ${promo.title}`}
          />
        </td>
      )}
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
              <span
                key={item.id}
                className="text-[11px] bg-orange-50 text-orange-800 border border-orange-200 px-2 py-0.5 rounded-md font-medium"
              >
                {i + 1}. {item.productName} ฿{item.promoPrice}
              </span>
            ))}
          </div>
        )}
      </td>
      {mode === "current" && (
        <td className="px-4 py-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onCopyLink(promo.id)}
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
      )}
      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
        {formatDate(promo.startDate)} – {formatDate(promo.endDate)}
      </td>
      <td className="px-4 py-3 space-y-1">
        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${badge.className}`}>
          {badge.label}
        </span>
        {promo.archivedAt && (
          <div className="text-[11px] text-slate-400 whitespace-nowrap">
            ย้ายเข้าประวัติ: {formatDate(promo.archivedAt)}
          </div>
        )}
      </td>
      <td className="px-4 py-3 text-right">
        <div className="inline-flex items-center justify-end gap-1">
          {mode === "history" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => onRestore(promo)}
              className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> กู้คืน
            </Button>
          )}
          <Link href={`/admin/promotions/${promo.id}`}>
            <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800">
              <Edit className="w-4 h-4 mr-1" /> แก้ไข / SKU
            </Button>
          </Link>
          {mode === "current" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => onArchive(promo)}
              className="text-rose-600 hover:text-rose-800 hover:bg-rose-50"
              title="ยกเลิกและย้ายไปประวัติ"
            >
              <Archive className="w-4 h-4 mr-1" /> ยกเลิก
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}
