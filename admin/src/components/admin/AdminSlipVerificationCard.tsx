"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { AlertTriangle, CheckCircle2, HelpCircle, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateOrderStatus } from "@/actions/order-status";
import type {
  PersistedSlipVerificationData,
  PersistedSlipVerificationStatus,
} from "@/lib/slip-verification-types";

interface AdminSlipVerificationCardProps {
  orderId: string;
  orderStatus: OrderStatus;
  orderTotal: number;
  verificationStatus: string | null;
  verificationData: unknown;
}

const STATUS_BADGES: Record<
  PersistedSlipVerificationStatus,
  { label: string; className: string }
> = {
  APPROVED: { label: "ตรวจอัตโนมัติผ่าน", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  MANUAL_APPROVED: { label: "แอดมินอนุมัติแล้ว", className: "bg-blue-100 text-blue-800 border-blue-200" },
  MANUAL_REVIEW: { label: "รอแอดมินตรวจสอบ", className: "bg-amber-100 text-amber-800 border-amber-200" },
  MISMATCH: { label: "ไม่ผ่านการตรวจ", className: "bg-red-100 text-red-800 border-red-200" },
};

const PROVIDER_LABELS: Record<string, string> = {
  SLIPOK: "SlipOK API",
  GEMINI_VISION: "Gemini Vision AI",
  NONE: "ยังไม่ได้เปิดระบบอ่านอัตโนมัติ",
};

function parseVerificationData(raw: unknown): PersistedSlipVerificationData | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<PersistedSlipVerificationData>;
  if (!candidate.extracted || !Array.isArray(candidate.checks)) return null;
  return candidate as PersistedSlipVerificationData;
}

function formatBaht(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "อ่านไม่ได้";
  return `฿${value.toLocaleString("th-TH", {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function AdminSlipVerificationCard({
  orderId,
  orderStatus,
  orderTotal,
  verificationStatus,
  verificationData,
}: AdminSlipVerificationCardProps) {
  const router = useRouter();
  const [approving, setApproving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const parsed = parseVerificationData(verificationData);
  const effectiveStatus = (verificationStatus || parsed?.status || "MANUAL_REVIEW") as PersistedSlipVerificationStatus;
  const badge = STATUS_BADGES[effectiveStatus] ?? STATUS_BADGES.MANUAL_REVIEW;

  const handleApprove = async () => {
    setApproving(true);
    setErrorMessage(null);
    try {
      await updateOrderStatus(orderId, "PAID");
      router.refresh();
    } catch {
      setErrorMessage("ไม่สามารถอนุมัติออเดอร์ได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setApproving(false);
    }
  };

  return (
    <div className="mt-4 rounded-lg border bg-slate-50/80 p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-slate-700" />
          <span>ผลการตรวจสอบสลิปอัตโนมัติ</span>
        </div>
        <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}>
          {badge.label}
        </span>
      </div>

      {parsed ? (
        <>
          {parsed.reason && (
            <div className="rounded-md bg-white border px-3 py-2 text-slate-700 flex items-start gap-2">
              {effectiveStatus === "APPROVED" || effectiveStatus === "MANUAL_APPROVED" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <span>{parsed.reason}</span>
            </div>
          )}

          <div className="rounded-md bg-white border p-3 space-y-1.5 text-slate-800">
            <div className="flex justify-between text-[11px] text-slate-500 border-b pb-1.5">
              <span>ข้อมูลที่อ่านได้จากสลิป</span>
              <span>{PROVIDER_LABELS[parsed.provider] ?? parsed.provider}</span>
            </div>
            <p><span className="text-slate-500">ยอดที่อ่านได้ / ออเดอร์:</span> <strong>{formatBaht(parsed.extracted.amount)}</strong> / {formatBaht(orderTotal)}</p>
            <p><span className="text-slate-500">ชื่อผู้รับ:</span> {parsed.extracted.receiver || "อ่านไม่ได้"}</p>
            <p><span className="text-slate-500">บัญชี/พร้อมเพย์ผู้รับ:</span> <span className="font-mono">{parsed.extracted.receiverAccount || "ไม่พบในภาพ"}</span></p>
            <p><span className="text-slate-500">วัน-เวลาโอน:</span> {[parsed.extracted.date, parsed.extracted.time].filter(Boolean).join(" ") || "อ่านไม่ได้"}</p>
            <p><span className="text-slate-500">ธนาคาร / ผู้โอน:</span> {[parsed.extracted.bank, parsed.extracted.sender].filter(Boolean).join(" • ") || "อ่านไม่ได้"}</p>
            <p><span className="text-slate-500">รหัสอ้างอิง:</span> <span className="font-mono">{parsed.extracted.transRef || "ไม่พบในภาพ"}</span></p>
          </div>

          {parsed.checks.length > 0 && (
            <div className="space-y-1">
              {parsed.checks.map((check, idx) => (
                <div key={idx} className="flex items-start gap-1.5 text-slate-700">
                  {check.passed === true ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : check.passed === false ? (
                    <XCircle className="h-3.5 w-3.5 text-red-600 shrink-0 mt-0.5" />
                  ) : (
                    <HelpCircle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <span><strong>{check.label}:</strong> {check.detail}</span>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <p className="text-slate-500">ยังไม่มีข้อมูลการอ่านสลิปอัตโนมัติสำหรับออเดอร์นี้</p>
      )}

      {errorMessage && <p className="text-red-600 font-medium">{errorMessage}</p>}

      {orderStatus === "PENDING" && (
        <Button
          type="button"
          size="sm"
          disabled={approving}
          onClick={handleApprove}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          {approving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> กำลังอนุมัติและออกคิว...
            </>
          ) : (
            "อนุมัติชำระเงิน & ออกคิว"
          )}
        </Button>
      )}
    </div>
  );
}
