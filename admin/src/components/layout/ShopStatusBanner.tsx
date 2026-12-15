"use client";

import { AlertCircle, Clock } from "lucide-react";
import { usePathname } from "next/navigation";
import { useShopStatus } from "@/context/ShopStatusContext";

export function ShopStatusBanner() {
  const pathname = usePathname();
  const { availability } = useShopStatus();

  if (availability.canOrder) return null;
  if (pathname && /\/admin(\/|$)/.test(pathname)) return null;

  const isBusy = availability.reason === "BUSY";

  return (
    <div
      role="status"
      className={`border-b px-4 py-3 text-sm ${
        isBusy
          ? "bg-red-50 border-red-200 text-red-900"
          : "bg-amber-50 border-amber-200 text-amber-950"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-start gap-2.5 sm:items-center">
        {isBusy ? (
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 sm:mt-0" />
        ) : (
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 sm:mt-0" />
        )}
        <div className="space-y-0.5">
          {availability.title && (
            <p className="font-bold leading-snug">{availability.title}</p>
          )}
          {availability.message && (
            <p className="whitespace-pre-line text-xs opacity-90 sm:text-sm">
              {availability.message}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
