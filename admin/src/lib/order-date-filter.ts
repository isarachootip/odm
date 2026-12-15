const BANGKOK_TIMEZONE = "Asia/Bangkok";
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const bangkokDatePartsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: BANGKOK_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const thaiShortDateFormatter = new Intl.DateTimeFormat("th-TH", {
  timeZone: BANGKOK_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function isValidDateKey(value: string): boolean {
  const match = DATE_KEY_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const candidate = new Date(Date.UTC(year, month - 1, day));

  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

export function formatBangkokDateKey(date: Date | string = new Date()): string {
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";

  const parts = bangkokDatePartsFormatter.formatToParts(parsed);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) return "";
  return `${year}-${month}-${day}`;
}

export function resolveEffectiveOrderDate(
  selectedDate: string | null | undefined,
  now: Date = new Date()
): string {
  const trimmed = selectedDate?.trim() ?? "";
  if (isValidDateKey(trimmed)) {
    return trimmed;
  }
  return formatBangkokDateKey(now);
}

export function isOrderOnDate(
  orderCreatedAt: Date | string,
  selectedDate: string | null | undefined,
  now: Date = new Date()
): boolean {
  const orderDateKey = formatBangkokDateKey(orderCreatedAt);
  if (!orderDateKey) return false;

  const targetDateKey = resolveEffectiveOrderDate(selectedDate, now);
  return orderDateKey === targetDateKey;
}

export function formatThaiDisplayDate(dateKey: string): string {
  if (!isValidDateKey(dateKey)) return dateKey;
  const noonBangkokDate = new Date(`${dateKey}T12:00:00+07:00`);
  return thaiShortDateFormatter.format(noonBangkokDate);
}
