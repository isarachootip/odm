"use client";

import { Gift, Sparkles, Clock, Award } from "lucide-react";
import type { CustomerLoyaltyRecord } from "@/lib/loyalty-service";
import {
  LOYALTY_POINTS_PER_ITEM,
  LOYALTY_REWARD_LABEL,
} from "@/lib/loyalty-rules";

interface PointsCardViewProps {
  record: CustomerLoyaltyRecord;
  sourceLabel?: string;
}

function formatThaiDate(iso: string): string {
  return new Date(iso).toLocaleString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function PointsCardView({ record, sourceLabel }: PointsCardViewProps) {
  const { summary } = record;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl overflow-hidden shadow-xl bg-gradient-to-br from-amber-800 via-amber-700 to-orange-600 text-white p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {record.pictureUrl ? (
              <img
                src={record.pictureUrl}
                alt={record.displayName}
                className="h-14 w-14 rounded-full object-cover border-2 border-amber-200/70 shadow-sm"
              />
            ) : (
              <div className="h-14 w-14 rounded-full bg-white/15 flex items-center justify-center border border-white/25">
                <Award className="h-7 w-7 text-amber-200" />
              </div>
            )}
            <div>
              <p className="text-xs uppercase tracking-widest text-amber-200 font-semibold">
                J-House Member Card
              </p>
              <h2 className="text-xl font-bold leading-tight">
                {record.displayName}
              </h2>
              {sourceLabel && (
                <p className="text-xs text-amber-100/80 mt-0.5">{sourceLabel}</p>
              )}
            </div>
          </div>

          {summary.canRedeem && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-white shadow">
              <Gift className="h-3.5 w-3.5" />
              แลกได้ {summary.redeemableCount} สิทธิ์
            </span>
          )}
        </div>

        <div className="mt-8 flex items-baseline gap-2">
          <span className="text-5xl font-extrabold tracking-tight">
            {summary.points.toLocaleString()}
          </span>
          <span className="text-amber-100 text-sm font-medium">
            / {summary.rewardThreshold} คะแนน
          </span>
        </div>

        <div className="mt-4">
          <div className="h-3 w-full rounded-full bg-black/25 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                summary.canRedeem ? "bg-emerald-400" : "bg-amber-300"
              }`}
              style={{ width: `${Math.max(4, summary.progressPercent)}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-amber-100">
            <span>
              {summary.canRedeem
                ? `พร้อมแลก ${LOYALTY_REWARD_LABEL} แล้ว! แจ้งพนักงานหน้าร้านได้เลย`
                : `สะสมอีก ${summary.remainingForReward} คะแนน รับฟรี ${LOYALTY_REWARD_LABEL}`}
            </span>
            <span className="font-bold">{summary.progressPercent}%</span>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/15 flex items-center gap-2 text-xs text-amber-100">
          <Sparkles className="h-4 w-4 text-amber-300 flex-shrink-0" />
          <span>
            รับ +{LOYALTY_POINTS_PER_ITEM} แต้มต่อจานทุกออเดอร์ที่ชำระเงินสำเร็จ • ครบ{" "}
            {summary.rewardThreshold} แต้ม แลกฟรี {LOYALTY_REWARD_LABEL}
          </span>
        </div>
      </div>

      <div className="rounded-2xl border bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="h-5 w-5 text-amber-600" />
          <h3 className="text-base font-bold text-slate-900">
            ประวัติการสะสมและใช้แต้ม
          </h3>
        </div>

        {record.transactions.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">
            ยังไม่มีประวัติรายการแต้มสะสม เริ่มสั่งอาหารผ่าน LINE เพื่อรับ +
            {LOYALTY_POINTS_PER_ITEM} แต้มต่อจานได้เลยครับ
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {record.transactions.map((tx) => (
              <li
                key={tx.id}
                className="py-3 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">
                    {tx.note || tx.type}
                  </p>
                  <p className="text-xs text-slate-400">
                    {formatThaiDate(tx.createdAt)} • คงเหลือ{" "}
                    {tx.balanceAfter.toLocaleString()} แต้ม
                  </p>
                </div>
                <span
                  className={`text-sm font-bold whitespace-nowrap ${
                    tx.delta >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {tx.delta >= 0 ? `+${tx.delta}` : tx.delta} แต้ม
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
