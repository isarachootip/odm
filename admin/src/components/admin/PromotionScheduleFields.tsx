"use client";

import type { BranchOption } from "./LinePromotionSendDialog";

export interface PromotionCtaScheduleValues {
  footerText: string;
  lineOrderUrl: string;
  actionLabel: string;
  actionUrl: string;
  startDate: string;
  endDate: string;
  branchId: string;
  isActive: boolean;
  sortOrder: number;
}

interface PromotionScheduleFieldsProps {
  values: PromotionCtaScheduleValues;
  branches: readonly BranchOption[];
  onPatch: (patch: Partial<PromotionCtaScheduleValues>) => void;
}

export function PromotionScheduleFields({
  values,
  branches,
  onPatch,
}: PromotionScheduleFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">แถบข้อความด้านล่าง (Footer Bar)</label>
          <input type="text" className="w-full p-2 border rounded-lg text-sm" value={values.footerText} onChange={(e) => onPatch({ footerText: e.target.value })} placeholder="สั่งล่วงหน้า สะดวก รวดเร็ว พร้อมรับทันที!" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">ลิงก์สั่งผ่าน LINE (LINE CTA)</label>
          <input type="text" className="w-full p-2 border rounded-lg text-sm" value={values.lineOrderUrl} onChange={(e) => onPatch({ lineOrderUrl: e.target.value })} placeholder="https://lin.ee/zHNI1PO" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">ข้อความปุ่ม (LINE ≤ 12 ตัวอักษร)</label>
          <input type="text" className="w-full p-2 border rounded-lg text-sm" value={values.actionLabel} onChange={(e) => onPatch({ actionLabel: e.target.value })} placeholder="ดูโปรโมชัน" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">ลิงก์ปลายทางกำหนดเอง (เว้นว่าง = หน้า Campaign นี้)</label>
          <input type="text" className="w-full p-2 border rounded-lg text-sm" value={values.actionUrl} onChange={(e) => onPatch({ actionUrl: e.target.value })} placeholder="เว้นว่างเพื่อใช้ /promotions/[id] อัตโนมัติ" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">วันที่เริ่ม</label>
          <input type="date" className="w-full p-2 border rounded-lg text-sm" value={values.startDate} onChange={(e) => onPatch({ startDate: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">วันสิ้นสุด</label>
          <input type="date" className="w-full p-2 border rounded-lg text-sm" value={values.endDate} onChange={(e) => onPatch({ endDate: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">สาขา (ตัวเลือก)</label>
          <select className="w-full p-2 border rounded-lg text-sm" value={values.branchId} onChange={(e) => onPatch({ branchId: e.target.value })}>
            <option value="">ทุกสาขา</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6 pt-1">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={values.isActive} onChange={(e) => onPatch({ isActive: e.target.checked })} />
          เปิดใช้งาน (Active)
        </label>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">ลำดับแสดงผล</label>
          <input type="number" className="w-20 p-1.5 border rounded-lg text-sm" value={values.sortOrder} onChange={(e) => onPatch({ sortOrder: Number.parseInt(e.target.value, 10) || 0 })} />
        </div>
      </div>
    </>
  );
}
