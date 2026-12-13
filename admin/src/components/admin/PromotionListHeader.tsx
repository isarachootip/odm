"use client";

import Link from "next/link";
import { ExternalLink, History, Megaphone, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

export type PromotionTab = "current" | "history";

interface PromotionListHeaderProps {
  activeTab: PromotionTab;
  currentCount: number;
  historyCount: number;
  selectedCount: number;
  onSwitchTab: (tab: PromotionTab) => void;
  onOpenLineDialog: () => void;
}

export function PromotionListHeader({
  activeTab,
  currentCount,
  historyCount,
  selectedCount,
  onSwitchTab,
  onOpenLineDialog,
}: PromotionListHeaderProps) {
  return (
    <>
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
            disabled={activeTab !== "current" || selectedCount === 0}
            onClick={onOpenLineDialog}
            className="bg-[#06C755] hover:bg-[#05b34c] text-white"
          >
            <Send className="w-4 h-4 mr-1.5" />
            ส่งไป LINE OA ({selectedCount})
          </Button>
          <Link href="/admin/promotions/new">
            <Button className="bg-orange-600 hover:bg-orange-700 text-white">
              <Plus className="w-4 h-4 mr-1.5" /> สร้างแคมเปญใหม่
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => onSwitchTab("current")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "current"
              ? "border-orange-600 text-orange-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Megaphone className="w-4 h-4" />
          ใช้งานอยู่ &amp; รอเริ่ม
          <span className="rounded-full bg-orange-100 text-orange-800 px-2 py-0.5 text-xs">
            {currentCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onSwitchTab("history")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "history"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <History className="w-4 h-4" />
          ประวัติโปรโมชัน (History)
          <span className="rounded-full bg-slate-100 text-slate-700 px-2 py-0.5 text-xs">
            {historyCount}
          </span>
        </button>
      </div>
    </>
  );
}
