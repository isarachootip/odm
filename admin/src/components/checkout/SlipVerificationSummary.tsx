"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  MessageCircle,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SlipVerificationSummaryData } from "@/lib/slip-verification-rules";

interface SlipVerificationSummaryProps {
  summary: SlipVerificationSummaryData;
  onRetryUpload?: () => void;
}

const PROVIDER_LABELS: Record<SlipVerificationSummaryData["provider"], string> = {
  SLIPOK: "SlipOK API",
  GEMINI_VISION: "AI อ่านสลิป (Gemini Vision)",
  NONE: "ยังไม่ได้เปิดระบบอ่านอัตโนมัติ",
};

function formatCurrency(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) return "อ่านไม่ได้";
  return `฿${amount.toLocaleString("th-TH", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function SlipVerificationSummary({
  summary,
  onRetryUpload,
}: SlipVerificationSummaryProps) {
  const isApproved = summary.status === "APPROVED";
  const isMismatch = summary.status === "MISMATCH";

  const toneClasses = isApproved
    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
    : isMismatch
      ? "bg-red-50 border-red-200 text-red-900"
      : "bg-amber-50 border-amber-200 text-amber-900";

  const StatusIcon = isApproved
    ? CheckCircle2
    : isMismatch
      ? XCircle
      : AlertTriangle;

  const iconColor = isApproved
    ? "text-emerald-600"
    : isMismatch
      ? "text-red-600"
      : "text-amber-600";

  const { extracted } = summary;
  const dateTimeText =
    extracted.date || extracted.time
      ? [extracted.date, extracted.time].filter(Boolean).join(" ")
      : "อ่านไม่ได้";

  return (
    <div className={`w-full rounded-xl border p-5 text-left space-y-4 ${toneClasses}`}>
      <div className="flex items-start gap-3">
        <StatusIcon className={`h-6 w-6 shrink-0 mt-0.5 ${iconColor}`} />
        <div className="space-y-1 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-base">{summary.headline}</h3>
            <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-semibold border">
              {summary.readable ? "อ่านไฟล์ได้" : "อ่านไฟล์ไม่ได้"}
            </span>
          </div>
          <p className="text-sm opacity-90">{summary.reason}</p>
        </div>
      </div>

      {/* Extracted Slip Summary */}
      <div className="rounded-lg bg-white/90 border p-4 text-xs text-slate-800 space-y-2">
        <div className="flex items-center justify-between font-semibold text-slate-900 border-b pb-2">
          <span>สรุปข้อมูลที่อ่านได้จากไฟล์</span>
          <span className="text-[11px] font-normal text-slate-500">
            {PROVIDER_LABELS[summary.provider]}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
          <div>
            <span className="text-slate-500">ชื่อไฟล์: </span>
            <span className="font-medium break-all">{summary.fileName}</span>
          </div>
          <div>
            <span className="text-slate-500">ยอดที่อ่านได้ / ยอดสั่งซื้อ: </span>
            <span className="font-semibold">
              {formatCurrency(extracted.amount)} / {formatCurrency(summary.orderTotal)}
            </span>
          </div>
          <div>
            <span className="text-slate-500">ธนาคาร: </span>
            <span className="font-medium">{extracted.bank || "อ่านไม่ได้"}</span>
          </div>
          <div>
            <span className="text-slate-500">วัน-เวลาโอน: </span>
            <span className="font-medium">{dateTimeText}</span>
          </div>
          <div>
            <span className="text-slate-500">ผู้โอน: </span>
            <span className="font-medium">{extracted.sender || "อ่านไม่ได้"}</span>
          </div>
          <div>
            <span className="text-slate-500">ผู้รับโอน: </span>
            <span className="font-medium">{extracted.receiver || "อ่านไม่ได้"}</span>
          </div>
          <div>
            <span className="text-slate-500">บัญชี/พร้อมเพย์ผู้รับ: </span>
            <span className="font-mono font-medium">
              {extracted.receiverAccount || "ไม่พบในภาพ"}
            </span>
          </div>
          <div>
            <span className="text-slate-500">รหัสอ้างอิง: </span>
            <span className="font-mono">{extracted.transRef || "ไม่พบในภาพ"}</span>
          </div>
        </div>
      </div>

      {/* Check Details */}
      <div className="rounded-lg bg-white/80 border p-3 space-y-1.5 text-xs text-slate-800">
        <p className="font-semibold text-slate-900">รายการตรวจสอบ</p>
        {summary.checks.map((check, idx) => (
          <div key={idx} className="flex items-start gap-2">
            {check.passed === true ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : check.passed === false ? (
              <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
            ) : (
              <HelpCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            )}
            <span>
              <strong>{check.label}:</strong> {check.detail}
            </span>
          </div>
        ))}
      </div>

      {/* LINE Notification Status */}
      <div className="rounded-lg bg-white/80 border p-3 text-xs text-slate-800 flex items-start gap-2">
        <MessageCircle
          className={`h-4 w-4 shrink-0 mt-0.5 ${
            summary.lineNotification.sent ? "text-[#06C755]" : "text-slate-500"
          }`}
        />
        <div>
          <p className="font-semibold text-slate-900">
            สถานะการแจ้งเตือน LINE:{" "}
            {summary.lineNotification.sent ? "ส่งแล้ว" : "ยังไม่ได้ส่ง"}
          </p>
          <p className="text-slate-600">{summary.lineNotification.reason}</p>
        </div>
      </div>

      {/* Points Awarded */}
      {summary.pointsAwarded && summary.pointsAwarded.delta > 0 && (
        <div className="rounded-lg bg-emerald-100/80 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 font-medium">
          🎁 ได้รับ +{summary.pointsAwarded.delta} แต้มสะสม (คงเหลือ{" "}
          {summary.pointsAwarded.balance} แต้ม)
        </div>
      )}

      {/* Next Step Guidance */}
      <div className="rounded-lg bg-white/70 border p-3 text-xs text-slate-800 space-y-2">
        <div className="flex items-center gap-1.5 font-semibold text-slate-900">
          <Clock className="h-4 w-4" />
          <span>ขั้นตอนถัดไป</span>
        </div>
        <p className="text-slate-700 leading-relaxed">{summary.nextStepText}</p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Link href="/tracker">
            <Button type="button" size="sm" variant="default">
              ติดตามสถานะคำสั่งซื้อ
            </Button>
          </Link>
          {!isApproved && onRetryUpload && (
            <Button type="button" size="sm" variant="outline" onClick={onRetryUpload}>
              อัปโหลดสลิปใหม่
            </Button>
          )}
          {summary.slipUrl && (
            <a href={summary.slipUrl} target="_blank" rel="noreferrer">
              <Button type="button" size="sm" variant="ghost">
                ดูรูปสลิปที่ส่ง
              </Button>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
