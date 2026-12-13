"use client";

import type { NumericLike, DateLike } from "@/lib/product-pricing";

interface ProductPromotionFieldsProps {
  promotionPrice?: NumericLike;
  promotionStart?: DateLike;
  promotionEnd?: DateLike;
}

function toDateValue(val: DateLike): string {
  if (!val) return "";
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export function ProductPromotionFields({
  promotionPrice,
  promotionStart,
  promotionEnd,
}: ProductPromotionFieldsProps) {
  const defaultPrice =
    promotionPrice !== null && promotionPrice !== undefined && promotionPrice !== ""
      ? Number(promotionPrice.toString())
      : "";

  return (
    <div className="rounded-lg border border-orange-200 bg-orange-50/50 p-4 space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-orange-800">
          ราคาโปรโมชันพิเศษ (Promotion Price)
        </h3>
        <p className="text-xs text-orange-700/80">
          กรอกราคาพิเศษและช่วงวันที่ (เช่น 30 บาท) ระบบจะปรับราคาให้อัตโนมัติทั้งหน้าเว็บและ LINE Chatbot และกลับราคาปกติเมื่อพ้นวันสิ้นสุด
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-gray-700">
            ราคาพิเศษ (บาท)
          </label>
          <input
            name="promotionPrice"
            type="number"
            min="0"
            step="any"
            defaultValue={defaultPrice}
            placeholder="เว้นว่าง = ราคาปกติ"
            className="flex h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/50 focus:border-orange-400"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-gray-700">
            วันเริ่มโปรโมชัน
          </label>
          <input
            name="promotionStart"
            type="date"
            defaultValue={toDateValue(promotionStart)}
            className="flex h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/50 focus:border-orange-400"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-gray-700">
            วันสิ้นสุดโปรโมชัน
          </label>
          <input
            name="promotionEnd"
            type="date"
            defaultValue={toDateValue(promotionEnd)}
            className="flex h-9 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/50 focus:border-orange-400"
          />
        </div>
      </div>
    </div>
  );
}
