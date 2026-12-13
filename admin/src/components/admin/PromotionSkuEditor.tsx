"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Plus, Search, Trash2, Tag } from "lucide-react";

export interface SkuProductOption {
  id: string;
  name: string;
  price: number;
  image: string;
}

export interface CampaignSkuRow {
  productId: string;
  promoPrice: number;
}

interface PromotionSkuEditorProps {
  products: readonly SkuProductOption[];
  items: readonly CampaignSkuRow[];
  onChange: (next: CampaignSkuRow[]) => void;
}

export function PromotionSkuEditor({ products, items, onChange }: PromotionSkuEditorProps) {
  const [query, setQuery] = useState("");
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const selectedSet = useMemo(() => new Set(items.map((i) => i.productId)), [items]);

  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => !selectedSet.has(p.id))
      .filter((p) => (!q ? true : p.name.toLowerCase().includes(q)))
      .slice(0, 8);
  }, [products, selectedSet, query]);

  const addSku = (product: SkuProductOption): void => {
    const defaultPromo = product.price > 30 ? 30 : product.price;
    onChange([...items, { productId: product.id, promoPrice: defaultPromo }]);
  };

  const updatePrice = (productId: string, value: string): void => {
    const num = Number(value);
    onChange(
      items.map((item) =>
        item.productId === productId
          ? { ...item, promoPrice: Number.isFinite(num) && num >= 0 ? num : 0 }
          : item
      )
    );
  };

  const removeSku = (productId: string): void => {
    onChange(items.filter((item) => item.productId !== productId));
  };

  const moveSku = (index: number, direction: -1 | 1): void => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  };

  return (
    <div className="rounded-xl border border-orange-200 bg-orange-50/40 p-4 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <Tag className="w-4 h-4 text-orange-600" />
          รายการเมนู (SKU) ที่ร่วมแคมเปญนี้ ({items.length} เมนู)
        </h3>
        <p className="text-xs text-slate-600 mt-0.5">
          เมนูที่เพิ่มจะแสดงบนหน้า Campaign Landing Page พร้อมราคาขีดฆ่า และอัปเดตราคาพิเศษทั้งหน้าเว็บ + LINE Chatbot อัตโนมัติ
        </p>
      </div>

      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((row, idx) => {
            const p = productMap.get(row.productId);
            if (!p) return null;
            return (
              <div
                key={row.productId}
                className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-lg border border-orange-200 shadow-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="w-6 h-6 rounded-full bg-orange-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {idx + 1}
                  </span>
                  <div className="relative w-10 h-10 rounded-md overflow-hidden bg-slate-100 flex-shrink-0">
                    <Image src={p.image} alt={p.name} fill className="object-cover" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{p.name}</div>
                    <div className="text-xs text-slate-500">ราคาปกติ ฿{p.price}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-orange-700">ราคาพิเศษ (฿)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={row.promoPrice}
                    onChange={(e) => updatePrice(row.productId, e.target.value)}
                    className="w-20 rounded-md border border-orange-300 px-2 py-1 text-sm font-bold text-red-600 text-right"
                  />
                  <button
                    type="button"
                    onClick={() => moveSku(idx, -1)}
                    disabled={idx === 0}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    title="เลื่อนขึ้น"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSku(idx, 1)}
                    disabled={idx === items.length - 1}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    title="เลื่อนลง"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSku(row.productId)}
                    className="p-1 text-red-500 hover:text-red-700"
                    title="ลบออก"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาเมนูเพื่อเพิ่มเข้าแคมเปญ (เช่น ข้าวหมูย่างจิ้มแจ่ว, ข้าวเมนชิคัตสึ)..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <div className="max-h-44 overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y">
          {candidates.length === 0 ? (
            <div className="p-3 text-center text-xs text-slate-400">ไม่พบเมนูที่สามารถเพิ่มได้</div>
          ) : (
            candidates.map((p) => (
              <div key={p.id} className="flex items-center justify-between px-3 py-2 hover:bg-slate-50">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative w-8 h-8 rounded overflow-hidden bg-slate-100 flex-shrink-0">
                    <Image src={p.image} alt={p.name} fill className="object-cover" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-800 truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-500">ปกติ ฿{p.price}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => addSku(p)}
                  className="inline-flex items-center gap-1 rounded-md bg-orange-100 hover:bg-orange-200 text-orange-800 px-2.5 py-1 text-xs font-semibold flex-shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> เพิ่ม SKU
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
