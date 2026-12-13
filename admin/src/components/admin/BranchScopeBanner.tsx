"use client";

import type { Branch } from "@prisma/client";
import { Store } from "lucide-react";
import { BranchSwitcher } from "./BranchSwitcher";

interface BranchScopeBannerProps {
  branches: Branch[];
  isAdmin: boolean;
  selectedBranchId: string | null;
  selectedBranchLabel: string | null;
  entityLabel: string;
  branchHint?: string;
  staffHint: string;
}

export function BranchScopeBanner({
  branches,
  isAdmin,
  selectedBranchId,
  selectedBranchLabel,
  entityLabel,
  branchHint,
  staffHint,
}: BranchScopeBannerProps) {
  return (
    <div className="rounded-xl border bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      {isAdmin ? (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full justify-between">
          <div className="text-sm text-gray-600">
            {selectedBranchId ? (
              <span>
                กำลังจัดการสถานะ{entityLabel}ของสาขา:{" "}
                <strong className="text-gray-900">{selectedBranchLabel}</strong>
                {branchHint && (
                  <span className="text-xs text-gray-500"> ({branchHint})</span>
                )}
              </span>
            ) : (
              <span>เลือกสาขาด้านขวาเพื่อเปิด-ปิด{entityLabel}แบบ Quick Toggle รายสาขา</span>
            )}
          </div>
          <div className="[&>div]:mb-0">
            <BranchSwitcher branches={branches} isAdmin={isAdmin} />
          </div>
        </div>
      ) : selectedBranchId ? (
        <div className="flex items-center gap-2 text-sm text-emerald-800">
          <Store className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>
            สาขาของคุณ: <strong>{selectedBranchLabel}</strong> ({staffHint})
          </span>
        </div>
      ) : (
        <div className="text-sm text-amber-700 font-medium">
          บัญชีของคุณยังไม่ได้ผูกกับสาขา กรุณาติดต่อผู้ดูแลระบบ (ADMIN) เพื่อกำหนดสาขา
        </div>
      )}
    </div>
  );
}
