"use client";

import { useState } from "react";

export interface BranchOption {
  id: string;
  name: string;
  code: string;
}

export interface BranchOverrideState {
  branchId: string;
  isActive: boolean;
}

interface BranchAvailabilityMatrixProps {
  branches: BranchOption[];
  initialConfigs?: ReadonlyArray<BranchOverrideState>;
  title?: string;
  description?: string;
}

export function BranchAvailabilityMatrix({
  branches,
  initialConfigs = [],
  title = "Branch Availability (สถานะแยกตามสาขา)",
  description = "กำหนดการเปิด-ปิดการแสดงผลเฉพาะสาขา (หากปิดสวิตช์หลักด้านบน จะปิดทุกสาขาโดยอัตโนมัติ)",
}: BranchAvailabilityMatrixProps) {
  const [branchStates, setBranchStates] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    const configByBranch = new Map(initialConfigs.map((c) => [c.branchId, c.isActive]));
    for (const branch of branches) {
      map[branch.id] = configByBranch.get(branch.id) ?? true;
    }
    return map;
  });

  if (branches.length === 0) {
    return null;
  }

  const serializedOverrides: BranchOverrideState[] = branches.map((b) => ({
    branchId: b.id,
    isActive: branchStates[b.id] ?? true,
  }));

  return (
    <div className="space-y-3 pt-4 border-t">
      <div>
        <label className="block text-sm font-medium text-gray-900">{title}</label>
        <p className="text-xs text-gray-500">{description}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {branches.map((branch) => {
          const isChecked = branchStates[branch.id] ?? true;
          return (
            <label
              key={branch.id}
              className={`flex items-center justify-between rounded-lg border px-3 py-2.5 cursor-pointer transition-colors ${
                isChecked
                  ? "border-emerald-200 bg-emerald-50/40"
                  : "border-gray-200 bg-gray-50"
              }`}
            >
              <div className="flex flex-col">
                <span className="text-sm font-medium text-gray-900">{branch.name}</span>
                <span className="text-[11px] font-mono text-gray-500">{branch.code}</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-medium ${
                    isChecked ? "text-emerald-700" : "text-gray-500"
                  }`}
                >
                  {isChecked ? "เปิด" : "ปิด"}
                </span>
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={(e) =>
                    setBranchStates((prev) => ({
                      ...prev,
                      [branch.id]: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                />
              </div>
            </label>
          );
        })}
      </div>

      <input
        type="hidden"
        name="branchOverrides"
        value={JSON.stringify(serializedOverrides)}
      />
    </div>
  );
}
