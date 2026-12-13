"use client";

import { useState } from "react";
import { Award, Gift, PlusCircle, MinusCircle, History } from "lucide-react";
import {
  adminAdjustCustomerPoints,
  adminRedeemCustomerReward,
} from "@/actions/loyalty";
import {
  LOYALTY_REWARD_LABEL,
  LOYALTY_REWARD_THRESHOLD,
  calculateLoyaltySummary,
} from "@/lib/loyalty-rules";
import type { LoyaltyTransactionRecord } from "@/lib/loyalty-service";

interface CustomerLoyaltyPanelProps {
  customerProfileId: string;
  initialPoints: number;
  initialTransactions: LoyaltyTransactionRecord[];
}

export function CustomerLoyaltyPanel({
  customerProfileId,
  initialPoints,
  initialTransactions,
}: CustomerLoyaltyPanelProps) {
  const [points, setPoints] = useState(initialPoints);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [deltaInput, setDeltaInput] = useState("10");
  const [noteInput, setNoteInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const summary = calculateLoyaltySummary(points);

  const recordLocal = (type: string, delta: number, balanceAfter: number, note: string) => {
    setTransactions((prev) => [
      { id: `local-${Date.now()}`, type, delta, balanceAfter, note, orderId: null, createdAt: new Date().toISOString() },
      ...prev,
    ]);
  };

  const handleRedeem = async () => {
    if (!confirm(`ยืนยันตัด ${LOYALTY_REWARD_THRESHOLD} แต้ม เพื่อแลก "${LOYALTY_REWARD_LABEL}"?`)) return;
    setBusy(true);
    setMsg(null);
    const res = await adminRedeemCustomerReward(customerProfileId, noteInput || undefined);
    setBusy(false);

    if (!res.success) return setMsg({ ok: false, text: res.error });
    setPoints(res.balance);
    recordLocal("REDEEM", res.delta, res.balance, noteInput || `แลกสิทธิ์ ${LOYALTY_REWARD_LABEL}`);
    setNoteInput("");
    setMsg({ ok: true, text: `แลกสิทธิ์สำเร็จ คงเหลือ ${res.balance} แต้ม` });
  };

  const handleAdjust = async (sign: 1 | -1) => {
    const amount = Number.parseInt(deltaInput, 10);
    if (!Number.isInteger(amount) || amount <= 0) {
      return setMsg({ ok: false, text: "กรุณากรอกจำนวนแต้มเป็นเลขจำนวนเต็มมากกว่า 0" });
    }
    const delta = amount * sign;
    setBusy(true);
    setMsg(null);
    const res = await adminAdjustCustomerPoints(customerProfileId, delta, noteInput || undefined);
    setBusy(false);

    if (!res.success) return setMsg({ ok: false, text: res.error });
    setPoints(res.balance);
    recordLocal("ADMIN_ADJUST", delta, res.balance, noteInput || (delta > 0 ? "แอดมินเพิ่มแต้ม" : "แอดมินลดแต้ม"));
    setNoteInput("");
    setMsg({ ok: true, text: `อัปเดตแต้มเรียบร้อย คงเหลือ ${res.balance} แต้ม` });
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-5 border border-amber-100">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">คะแนนสะสมสมาชิก</h2>
            <p className="text-xs text-gray-500">
              ครบ {summary.rewardThreshold} แต้ม รับฟรี {LOYALTY_REWARD_LABEL}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-3xl font-extrabold text-amber-600">{summary.points.toLocaleString()}</p>
          <p className="text-xs text-gray-500">
            {summary.canRedeem ? `แลกได้ ${summary.redeemableCount} สิทธิ์` : `อีก ${summary.remainingForReward} แต้ม`}
          </p>
        </div>
      </div>

      <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${summary.canRedeem ? "bg-emerald-500" : "bg-amber-500"}`}
          style={{ width: `${Math.max(4, summary.progressPercent)}%` }}
        />
      </div>

      {msg && (
        <div className={`rounded-lg px-3 py-2 text-xs font-medium border ${msg.ok ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200"}`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <input
          type="number"
          min={1}
          value={deltaInput}
          onChange={(e) => setDeltaInput(e.target.value)}
          placeholder="จำนวนแต้ม"
          className="h-10 rounded-lg border px-3 text-sm"
        />
        <input
          type="text"
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          placeholder="หมายเหตุ (เช่น โปรโมชั่น / แลกจานฟรี)"
          className="h-10 rounded-lg border px-3 text-sm md:col-span-2"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || !summary.canRedeem}
          onClick={handleRedeem}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold px-4 py-2"
        >
          <Gift className="h-4 w-4" />
          แลกรางวัล (-{LOYALTY_REWARD_THRESHOLD} แต้ม)
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => handleAdjust(1)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-semibold px-3 py-2"
        >
          <PlusCircle className="h-4 w-4" />
          เพิ่มแต้ม
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => handleAdjust(-1)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold px-3 py-2"
        >
          <MinusCircle className="h-4 w-4" />
          ลดแต้ม
        </button>
      </div>

      {transactions.length > 0 && (
        <div className="border-t pt-4">
          <h3 className="text-xs font-bold uppercase text-gray-500 flex items-center gap-1.5 mb-2">
            <History className="h-3.5 w-3.5" /> ประวัติแต้มล่าสุด
          </h3>
          <ul className="divide-y divide-gray-100 max-h-56 overflow-y-auto">
            {transactions.slice(0, 15).map((tx) => (
              <li key={tx.id} className="py-2 flex items-center justify-between text-xs gap-3">
                <span className="text-gray-700 truncate">
                  {tx.note || tx.type} ({new Date(tx.createdAt).toLocaleDateString("th-TH")})
                </span>
                <span className={`font-bold whitespace-nowrap ${tx.delta >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {tx.delta >= 0 ? `+${tx.delta}` : tx.delta} (คงเหลือ {tx.balanceAfter})
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
