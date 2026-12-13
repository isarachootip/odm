"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { ToggleResult } from "@/actions/branch-catalog";

interface BranchStatusToggleProps {
  initialActive: boolean;
  disabled?: boolean;
  disabledReason?: string;
  label?: string;
  onToggle: (nextActive: boolean) => Promise<ToggleResult>;
}

export function BranchStatusToggle({
  initialActive,
  disabled = false,
  disabledReason,
  label = "Toggle status",
  onToggle,
}: BranchStatusToggleProps) {
  const [checked, setChecked] = useState(initialActive);
  const [isPending, startTransition] = useTransition();

  const handleClick = () => {
    if (disabled || isPending) return;
    const nextValue = !checked;
    setChecked(nextValue);

    startTransition(async () => {
      const result = await onToggle(nextValue);
      if (result.error) {
        setChecked(!nextValue);
        toast.error(result.error);
      } else {
        toast.success(nextValue ? "เปิดการขายในสาขานี้แล้ว" : "ปิดการขายในสาขานี้แล้ว");
      }
    });
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled || isPending}
        onClick={handleClick}
        title={disabled ? disabledReason : label}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-400/60 ${
          disabled
            ? "cursor-not-allowed bg-gray-200 opacity-60"
            : checked
            ? "cursor-pointer bg-emerald-500"
            : "cursor-pointer bg-gray-300"
        }`}
      >
        <span
          className={`inline-flex h-5 w-5 transform items-center justify-center rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        >
          {isPending && <Loader2 className="h-3 w-3 animate-spin text-gray-500" />}
        </span>
      </button>
      {disabled && disabledReason ? (
        <span className="text-[10px] font-medium text-amber-700">{disabledReason}</span>
      ) : (
        <span className={`text-[10px] font-medium ${checked ? "text-emerald-700" : "text-gray-500"}`}>
          {checked ? "เปิดขาย" : "ปิดชั่วคราว"}
        </span>
      )}
    </div>
  );
}
