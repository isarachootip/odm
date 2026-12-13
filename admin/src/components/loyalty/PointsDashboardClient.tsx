"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn, signOut } from "next-auth/react";
import { Search, LogOut, UtensilsCrossed, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PointsCardView } from "@/components/loyalty/PointsCardView";
import type { CustomerLoyaltyRecord } from "@/lib/loyalty-service";

interface PointsDashboardClientProps {
  initialRecord: CustomerLoyaltyRecord | null;
  authSource: "line-session" | "line-token" | "guest";
  hasLineLogin: boolean;
  tokenError?: string | null;
}

export function PointsDashboardClient({
  initialRecord,
  authSource,
  hasLineLogin,
  tokenError,
}: PointsDashboardClientProps) {
  const [record, setRecord] = useState<CustomerLoyaltyRecord | null>(initialRecord);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(tokenError || null);

  const handlePhoneLookup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!phone.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/loyalty/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim() }),
      });
      const data = (await res.json()) as {
        loyalty?: CustomerLoyaltyRecord;
        error?: string;
      };
      if (!res.ok || !data.loyalty) {
        setRecord(null);
        setError(data.error || "ไม่พบข้อมูลสมาชิก");
      } else {
        setRecord(data.loyalty);
      }
    } catch {
      setError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่");
    } finally {
      setLoading(false);
    }
  };

  const sourceLabel =
    authSource === "line-session"
      ? "เชื่อมต่อบัญชี LINE แล้ว"
      : authSource === "line-token"
      ? "เปิดจากแชท LINE J-House"
      : undefined;

  return (
    <div className="max-w-xl mx-auto px-4 py-8 sm:py-12 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          บัตรสะสมแต้ม J-House
        </h1>
        <p className="text-sm text-slate-500">
          เช็กคะแนนสะสมและสิทธิ์แลกอาหารจานเดียวฟรีได้ทันที
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700 text-center">
          {error}
        </div>
      )}

      {record ? (
        <>
          <PointsCardView record={record} sourceLabel={sourceLabel} />
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/products">
              <Button className="bg-amber-600 hover:bg-amber-700 text-white gap-2">
                <UtensilsCrossed className="h-4 w-4" />
                ดูเมนูอาหาร
              </Button>
            </Link>
            <Link href="/tracker">
              <Button variant="outline">ติดตามสถานะอาหาร</Button>
            </Link>
            {authSource === "line-session" && (
              <Button
                variant="ghost"
                className="text-slate-500 gap-1.5"
                onClick={() => signOut({ callbackUrl: "/th/points" })}
              >
                <LogOut className="h-4 w-4" />
                ออกจากระบบ
              </Button>
            )}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border bg-white p-6 shadow-sm space-y-6">
          {hasLineLogin && (
            <div className="space-y-3">
              <Button
                type="button"
                className="w-full h-12 bg-[#06C755] hover:bg-[#05b34c] text-white font-bold text-base"
                onClick={() => signIn("line", { callbackUrl: "/th/points" })}
              >
                เข้าสู่ระบบด้วย LINE เพื่อดูแต้มอัตโนมัติ
              </Button>
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 text-slate-400">
                    หรือตรวจสอบด้วยเบอร์โทรศัพท์
                  </span>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handlePhoneLookup} className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">
              เบอร์โทรศัพท์ที่ลงทะเบียนไว้กับทางร้าน
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="เช่น 0812345678"
                  className="h-11 w-full rounded-lg border border-slate-300 pl-10 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="h-11 bg-amber-600 hover:bg-amber-700 text-white px-5"
              >
                {loading ? "กำลังค้นหา..." : "เช็กแต้ม"}
              </Button>
            </div>
          </form>

          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 flex items-start gap-2.5">
            <MessageCircle className="h-4 w-4 mt-0.5 flex-shrink-0 text-emerald-600" />
            <p>
              <strong>เคล็ดลับ:</strong> สามารถพิมพ์คำว่า{" "}
              <code className="font-bold">สะสมแต้ม</code> ในแชท LINE J-House
              เพื่อเปิดดูบัตรสมาชิกของคุณได้ทันทีโดยไม่ต้องกรอกเบอร์โทรครับ
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
