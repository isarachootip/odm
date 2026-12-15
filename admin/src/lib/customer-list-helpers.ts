const BANGKOK_TIMEZONE = "Asia/Bangkok";

const thaiDateFormatter = new Intl.DateTimeFormat("th-TH", {
  timeZone: BANGKOK_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const bangkokTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: BANGKOK_TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export interface AdminCustomerItem {
  id: string;
  lineUserId: string;
  nickname: string | null;
  phone: string | null;
  department: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  _count: {
    Order: number;
  };
  totalSpent: number;
}

export interface CustomerFormValues {
  nickname: string;
  phone: string;
  department: string;
  lineUserId: string;
}

export interface FormattedCustomerDate {
  dateLabel: string;
  timeLabel: string;
}

interface SortableCustomer {
  id: string;
  createdAt?: Date | string | null;
}

interface SearchableCustomer extends SortableCustomer {
  nickname?: string | null;
  phone?: string | null;
  department?: string | null;
}

function parseTimestamp(value: Date | string | null | undefined): number {
  if (value === null || value === undefined) return Number.NEGATIVE_INFINITY;
  const parsed = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isNaN(parsed) ? Number.NEGATIVE_INFINITY : parsed;
}

export function sortCustomersByNewestFirst<T extends SortableCustomer>(
  customers: readonly T[]
): T[] {
  return [...customers].sort((a, b) => {
    const timeDiff = parseTimestamp(b.createdAt) - parseTimestamp(a.createdAt);
    if (timeDiff !== 0) return timeDiff;
    return b.id.localeCompare(a.id);
  });
}

export function filterAndSortCustomers<T extends SearchableCustomer>(
  customers: readonly T[],
  searchTerm: string
): T[] {
  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filtered = normalizedQuery
    ? customers.filter((customer) => {
        const nickname = (customer.nickname ?? "").toLowerCase();
        const phone = (customer.phone ?? "").toLowerCase();
        const department = (customer.department ?? "").toLowerCase();
        return (
          nickname.includes(normalizedQuery) ||
          phone.includes(normalizedQuery) ||
          department.includes(normalizedQuery)
        );
      })
    : customers;

  return sortCustomersByNewestFirst(filtered);
}

export function formatCustomerRegisteredDate(
  value: Date | string | null | undefined
): FormattedCustomerDate {
  if (value === null || value === undefined) {
    return { dateLabel: "-", timeLabel: "" };
  }

  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { dateLabel: "-", timeLabel: "" };
  }

  return {
    dateLabel: thaiDateFormatter.format(parsed),
    timeLabel: `${bangkokTimeFormatter.format(parsed)} น.`,
  };
}
