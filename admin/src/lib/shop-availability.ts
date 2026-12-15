export interface ShopAvailabilityConfig {
  isBusyMode?: boolean | null;
  busyMessage?: string | null;
  isScheduleEnabled?: boolean | null;
  openTime?: string | null;
  closeTime?: string | null;
}

export type ShopAvailabilityReason = "OPEN" | "NOT_OPEN_YET" | "CLOSED" | "BUSY";

export interface ShopAvailabilityResult {
  canOrder: boolean;
  reason: ShopAvailabilityReason;
  title: string | null;
  message: string | null;
}

export const DEFAULT_BUSY_MESSAGE =
  "ขออภัย ขณะนี้ร้านมีออเดอร์จำนวนมาก ของดรับออเดอร์ออนไลน์ชั่วคราวครับ";

const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTimeToMinutes(value: string | null | undefined): number | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const match = TIME_24H_REGEX.exec(trimmed);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours * 60 + minutes;
}

export function getBangkokMinutes(now: Date = new Date()): number {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = formatter.formatToParts(now);
  const rawHour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const rawMinute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return (rawHour % 24) * 60 + rawMinute;
}

function formatMinutes24h(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function evaluateShopOrderAvailability(
  config: ShopAvailabilityConfig | null | undefined,
  now: Date = new Date()
): ShopAvailabilityResult {
  if (!config) {
    return { canOrder: true, reason: "OPEN", title: null, message: null };
  }

  if (config.isScheduleEnabled) {
    const openMinutes = parseTimeToMinutes(config.openTime);
    const closeMinutes = parseTimeToMinutes(config.closeTime);

    if (openMinutes !== null && closeMinutes !== null && openMinutes !== closeMinutes) {
      const currentMinutes = getBangkokMinutes(now);
      const openLabel = formatMinutes24h(openMinutes);
      const closeLabel = formatMinutes24h(closeMinutes);

      if (openMinutes < closeMinutes) {
        if (currentMinutes < openMinutes) {
          return {
            canOrder: false,
            reason: "NOT_OPEN_YET",
            title: "ร้านยังไม่เปิดให้บริการ",
            message: `🥱 ร้านยังไม่เปิดครับ\n\n⏰ เปิดรับออเดอร์เวลา ${openLabel} น. ครับ\n(ขออภัยในความไม่สะดวก)`,
          };
        }
        if (currentMinutes >= closeMinutes) {
          return {
            canOrder: false,
            reason: "CLOSED",
            title: "ร้านปิดรับออเดอร์แล้ว",
            message: `😴 ร้านปิดรับออเดอร์แล้วครับ\n\n⏰ เวลาทำการ ${openLabel} - ${closeLabel} น.\n(เจอกันใหม่พรุ่งนี้นะครับ 👋)`,
          };
        }
      } else {
        const isOpenOvernight = currentMinutes >= openMinutes || currentMinutes < closeMinutes;
        if (!isOpenOvernight) {
          return {
            canOrder: false,
            reason: "CLOSED",
            title: "ร้านปิดรับออเดอร์แล้ว",
            message: `😴 ร้านปิดรับออเดอร์แล้วครับ\n\n⏰ เวลาทำการ ${openLabel} - ${closeLabel} น.\n(ขออภัยในความไม่สะดวก)`,
          };
        }
      }
    }
  }

  if (config.isBusyMode) {
    return {
      canOrder: false,
      reason: "BUSY",
      title: "งดรับออเดอร์ชั่วคราว (Busy Mode)",
      message: config.busyMessage?.trim() || DEFAULT_BUSY_MESSAGE,
    };
  }

  return { canOrder: true, reason: "OPEN", title: null, message: null };
}
