'use client';

import { Building2, Globe, RotateCcw } from "lucide-react";
import type { BranchSummary } from "@/lib/shop-config-service";

interface ShopConfigBranchBarProps {
  branches: BranchSummary[];
  selectedBranchId: string | null;
  overrideBranchIds: string[];
  isCustomOverride: boolean;
  isLoading: boolean;
  isPending: boolean;
  onSelectBranch: (branchId: string | null) => void;
  onResetToGlobal: () => void;
}

export default function ShopConfigBranchBar({
  branches,
  selectedBranchId,
  overrideBranchIds,
  isCustomOverride,
  isLoading,
  isPending,
  onSelectBranch,
  onResetToGlobal,
}: ShopConfigBranchBarProps) {
  const selectedBranch = branches.find((b) => b.id === selectedBranchId) ?? null;

  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-orange-600" />
            เลือกร้าน / สาขาที่ต้องการตั้งค่า
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            ค่าเริ่มต้นหลักของระบบคือสาขา HQ — สาขาที่ไม่ได้ตั้งค่าแยกจะอิงค่าของ HQ (และ Global) อัตโนมัติ
          </p>
        </div>

        {selectedBranch && isCustomOverride && (
          <button
            type="button"
            onClick={onResetToGlobal}
            disabled={isPending || isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            รีเซ็ตกลับไปใช้ค่ากลาง
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={isLoading}
          onClick={() => onSelectBranch(null)}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border transition-all ${
            selectedBranchId === null
              ? "bg-orange-600 text-white border-orange-600 shadow-sm"
              : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
          }`}
        >
          <Globe className="w-4 h-4" />
          ค่าเริ่มต้นกลาง (Global)
        </button>

        {branches.map((branch) => {
          const isSelected = selectedBranchId === branch.id;
          const hasOverride = overrideBranchIds.includes(branch.id);
          return (
            <button
              key={branch.id}
              type="button"
              disabled={isLoading}
              onClick={() => onSelectBranch(branch.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border transition-all ${
                isSelected
                  ? "bg-orange-600 text-white border-orange-600 shadow-sm"
                  : "bg-white text-gray-800 border-gray-200 hover:bg-orange-50 hover:border-orange-200"
              }`}
            >
              <span>
                {branch.code} ({branch.name})
              </span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                  isSelected
                    ? "bg-white/20 text-white"
                    : hasOverride
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-gray-100 text-gray-500"
                }`}
              >
                {hasOverride ? "ตั้งค่าแยก" : "ค่ากลาง"}
              </span>
            </button>
          );
        })}
      </div>

      <div
        className={`text-xs px-3 py-2 rounded-lg border ${
          selectedBranch === null
            ? "bg-blue-50 border-blue-200 text-blue-800"
            : isCustomOverride
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-amber-50 border-amber-200 text-amber-800"
        }`}
      >
        {isLoading
          ? "กำลังโหลดการตั้งค่าของสาขา..."
          : selectedBranch === null
            ? "🌐 กำลังแก้ไขค่าเริ่มต้นกลาง (Global) — มีผลกับทุกสาขาที่ยังไม่ได้ตั้งค่าแยก"
            : isCustomOverride
              ? `✅ สาขา ${selectedBranch.code} (${selectedBranch.name}) ใช้การตั้งค่าเฉพาะสาขานี้ (ไม่กระทบสาขาอื่น)`
              : `ℹ️ สาขา ${selectedBranch.code} (${selectedBranch.name}) กำลังดึงค่าจากค่ากลาง — หากกดบันทึก ระบบจะแยกการตั้งค่าให้สาขานี้โดยเฉพาะ`}
      </div>
    </div>
  );
}
