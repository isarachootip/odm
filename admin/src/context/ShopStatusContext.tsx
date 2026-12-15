"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  evaluateShopOrderAvailability,
  type ShopAvailabilityConfig,
  type ShopAvailabilityResult,
} from "@/lib/shop-availability";

interface ShopStatusContextValue {
  config: ShopAvailabilityConfig | null;
  availability: ShopAvailabilityResult;
}

const DEFAULT_AVAILABILITY: ShopAvailabilityResult = {
  canOrder: true,
  reason: "OPEN",
  title: null,
  message: null,
};

const ShopStatusContext = createContext<ShopStatusContextValue>({
  config: null,
  availability: DEFAULT_AVAILABILITY,
});

interface ShopStatusProviderProps {
  initialConfig: ShopAvailabilityConfig | null;
  children: ReactNode;
}

const REFRESH_INTERVAL_MS = 60_000;

export function ShopStatusProvider({ initialConfig, children }: ShopStatusProviderProps) {
  const [config, setConfig] = useState<ShopAvailabilityConfig | null>(initialConfig);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      try {
        const res = await fetch("/api/admin/shop-config", { cache: "no-store" });
        if (!res.ok) return;
        const data: unknown = await res.json();
        if (active && data && typeof data === "object" && !("error" in data)) {
          setConfig(data as ShopAvailabilityConfig);
        }
      } catch {
        // Keep last known config when offline
      } finally {
        if (active) setNow(new Date());
      }
    };

    const timer = window.setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const availability = useMemo(
    () => evaluateShopOrderAvailability(config, now),
    [config, now]
  );

  const value = useMemo<ShopStatusContextValue>(
    () => ({ config, availability }),
    [config, availability]
  );

  return <ShopStatusContext.Provider value={value}>{children}</ShopStatusContext.Provider>;
}

export function useShopStatus(): ShopStatusContextValue {
  return useContext(ShopStatusContext);
}
