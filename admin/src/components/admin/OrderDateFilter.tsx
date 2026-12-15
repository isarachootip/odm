"use client";

import { Calendar as CalendarIcon, RotateCcw } from "lucide-react";
import { formatThaiDisplayDate } from "@/lib/order-date-filter";

interface OrderDateFilterProps {
  effectiveDate: string;
  todayDate: string;
  onChange: (nextDate: string) => void;
}

export function OrderDateFilter({
  effectiveDate,
  todayDate,
  onChange,
}: OrderDateFilterProps) {
  const isToday = effectiveDate === todayDate;
  const thaiDisplayDate = formatThaiDisplayDate(effectiveDate);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 border rounded-md px-3 py-2 bg-white w-fit">
          <CalendarIcon size={16} className="text-gray-500 shrink-0" />
          <input
            type="date"
            aria-label="เลือกวันที่แสดงออเดอร์"
            className="text-sm text-gray-700 outline-none cursor-pointer bg-transparent"
            value={effectiveDate}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>

        {!isToday && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 bg-white border rounded-md hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            วันนี้
          </button>
        )}
      </div>

      <p className="text-xs text-gray-500 mt-1">
        {isToday
          ? `แสดงออเดอร์วันปัจจุบัน (${thaiDisplayDate})`
          : `แสดงออเดอร์วันที่ ${thaiDisplayDate}`}
      </p>
    </div>
  );
}
