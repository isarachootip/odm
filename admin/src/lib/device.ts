/**
 * Server-side & utility functions for device and mobile detection
 */

/**
 * Checks if a given User-Agent string corresponds to a mobile device
 */
export function isMobileUserAgent(userAgent?: string | null): boolean {
  if (!userAgent) return false;

  const mobileRegex = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|mobile|CriOS/i;
  return mobileRegex.test(userAgent);
}

/**
 * Checks if a given User-Agent string corresponds to a tablet device
 */
export function isTabletUserAgent(userAgent?: string | null): boolean {
  if (!userAgent) return false;

  const tabletRegex = /iPad|Android(?!.*Mobile)|Tablet|Silk/i;
  return tabletRegex.test(userAgent);
}

/**
 * Detects device category from User-Agent string
 */
export function getDeviceFromUserAgent(userAgent?: string | null): "mobile" | "tablet" | "desktop" {
  if (!userAgent) return "desktop";
  if (isTabletUserAgent(userAgent)) return "tablet";
  if (isMobileUserAgent(userAgent)) return "mobile";
  return "desktop";
}
