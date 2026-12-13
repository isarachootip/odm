"use client";

import React from "react";
import { useIsMobile } from "@/hooks/use-mobile";

interface ResponsiveViewProps {
  /**
   * Component or ReactNode rendered when on mobile screen (< 768px)
   */
  mobile: React.ReactNode;
  /**
   * Component or ReactNode rendered when on desktop screen (>= 768px)
   */
  desktop: React.ReactNode;
  /**
   * Optional custom breakpoint in pixels (default: 768)
   */
  breakpoint?: number;
  /**
   * Optional fallback while checking initial state (prevents layout flash)
   */
  fallback?: React.ReactNode;
}

/**
 * High-Level Component to switch between Mobile and Desktop screens/components effortlessly.
 * Usage:
 * ```tsx
 * <ResponsiveView
 *   mobile={<MobileOrderScreen orders={orders} />}
 *   desktop={<DesktopOrderScreen orders={orders} />}
 * />
 * ```
 */
export function ResponsiveView({
  mobile,
  desktop,
  breakpoint = 768,
  fallback = null,
}: ResponsiveViewProps) {
  const [mounted, setMounted] = React.useState(false);
  const isMobile = useIsMobile(breakpoint);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return fallback ? (
      <>{fallback}</>
    ) : (
      <>
        {/* Render responsive CSS visibility to avoid hydration mismatch layout pop */}
        <div className="block md:hidden">{mobile}</div>
        <div className="hidden md:block">{desktop}</div>
      </>
    );
  }

  return <>{isMobile ? mobile : desktop}</>;
}
