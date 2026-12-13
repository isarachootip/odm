"use client";

import { useEffect, useState } from "react";

const MOBILE_BREAKPOINT = 768;
const TABLET_BREAKPOINT = 1024;

export type DeviceType = "mobile" | "tablet" | "desktop";

/**
 * Hook to detect if the current device/viewport is mobile (< 768px)
 * Supports custom breakpoint and SSR-safe initial state
 */
export function useIsMobile(breakpoint: number = MOBILE_BREAKPOINT): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    // Check matchMedia for responsive breakpoint
    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    
    const onChange = () => {
      setIsMobile(window.innerWidth < breakpoint);
    };

    mql.addEventListener("change", onChange);
    setIsMobile(window.innerWidth < breakpoint);

    return () => mql.removeEventListener("change", onChange);
  }, [breakpoint]);

  return isMobile;
}

/**
 * Hook to get comprehensive device information (mobile, tablet, desktop, touch support)
 */
export function useDeviceType(): {
  device: DeviceType;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isTouch: boolean;
} {
  const [deviceState, setDeviceState] = useState<{
    device: DeviceType;
    isMobile: boolean;
    isTablet: boolean;
    isDesktop: boolean;
    isTouch: boolean;
  }>({
    device: "desktop",
    isMobile: false,
    isTablet: false,
    isDesktop: true,
    isTouch: false,
  });

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      const isTouch = 
        "ontouchstart" in window || 
        navigator.maxTouchPoints > 0;

      let device: DeviceType = "desktop";
      if (width < MOBILE_BREAKPOINT) {
        device = "mobile";
      } else if (width < TABLET_BREAKPOINT) {
        device = "tablet";
      }

      setDeviceState({
        device,
        isMobile: device === "mobile",
        isTablet: device === "tablet",
        isDesktop: device === "desktop",
        isTouch,
      });
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return deviceState;
}
