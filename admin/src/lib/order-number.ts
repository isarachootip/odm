const BANGKOK_TIMEZONE = "Asia/Bangkok";
const DEFAULT_BRANCH_CODE = "HQ";
const RUNNING_DIGITS = 4;

const bangkokDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: BANGKOK_TIMEZONE,
  year: "2-digit",
  month: "2-digit",
  day: "2-digit",
});

export function normalizeBranchCode(
  branchCode?: string | null,
  fallback: string = DEFAULT_BRANCH_CODE
): string {
  const trimmed = branchCode?.trim();
  if (trimmed) {
    return trimmed.toUpperCase();
  }
  return fallback.trim().toUpperCase() || DEFAULT_BRANCH_CODE;
}

export function formatBangkokYYMMDD(date: Date = new Date()): string {
  const parts = bangkokDateFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "00";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}${month}${day}`;
}

export function buildOrderNumberPrefix(
  branchCode?: string | null,
  date: Date = new Date()
): string {
  return `${normalizeBranchCode(branchCode)}${formatBangkokYYMMDD(date)}`;
}

export function computeNextOrderNumber(
  branchCode: string | null | undefined,
  existingOrderNumbers: readonly (string | null | undefined)[],
  date: Date = new Date()
): string {
  const prefix = buildOrderNumberPrefix(branchCode, date);
  let maxRunningNo = 0;

  for (const rawOrderNumber of existingOrderNumbers) {
    if (!rawOrderNumber) continue;
    const upper = rawOrderNumber.trim().toUpperCase();
    if (!upper.startsWith(prefix)) continue;

    const suffix = upper.slice(prefix.length);
    if (!/^\d{4,}$/.test(suffix)) continue;

    const parsed = Number.parseInt(suffix, 10);
    if (!Number.isNaN(parsed) && parsed > maxRunningNo) {
      maxRunningNo = parsed;
    }
  }

  const nextRunningNo = maxRunningNo + 1;
  return `${prefix}${String(nextRunningNo).padStart(RUNNING_DIGITS, "0")}`;
}
