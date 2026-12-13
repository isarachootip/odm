import { prisma } from "@/lib/prisma";
import { ensureFulfillmentSchema } from "@/lib/ensure-schema";
import {
  calculateLoyaltySummary,
  type LoyaltySummary,
} from "@/lib/loyalty-rules";

export interface LoyaltyTransactionRecord {
  id: string;
  type: string;
  delta: number;
  balanceAfter: number;
  note: string | null;
  orderId: string | null;
  createdAt: string;
}

export interface CustomerLoyaltyRecord {
  id: string;
  lineUserId: string;
  displayName: string;
  pictureUrl: string | null;
  phone: string | null;
  isConsent: boolean;
  summary: LoyaltySummary;
  transactions: LoyaltyTransactionRecord[];
}

interface RawProfileWithTx {
  id: string;
  lineUserId: string;
  nickname: string | null;
  lineDisplayName: string | null;
  linePictureUrl: string | null;
  phone: string | null;
  isConsent: boolean;
  points: number;
  PointTransactions: Array<{
    id: string;
    type: string;
    delta: number;
    balanceAfter: number;
    note: string | null;
    orderId: string | null;
    createdAt: Date;
  }>;
}

function mapProfileToRecord(profile: RawProfileWithTx): CustomerLoyaltyRecord {
  return {
    id: profile.id,
    lineUserId: profile.lineUserId,
    displayName:
      profile.nickname || profile.lineDisplayName || "ลูกค้าสมาชิก J-House",
    pictureUrl: profile.linePictureUrl,
    phone: profile.phone,
    isConsent: profile.isConsent,
    summary: calculateLoyaltySummary(profile.points),
    transactions: profile.PointTransactions.map((t) => ({
      id: t.id,
      type: t.type,
      delta: t.delta,
      balanceAfter: t.balanceAfter,
      note: t.note,
      orderId: t.orderId,
      createdAt: t.createdAt.toISOString(),
    })),
  };
}

export async function getCustomerLoyaltyByLineUserId(
  lineUserId: string
): Promise<CustomerLoyaltyRecord | null> {
  await ensureFulfillmentSchema();
  const profile = await prisma.customerProfile.findUnique({
    where: { lineUserId },
    include: { PointTransactions: { orderBy: { createdAt: "desc" }, take: 25 } },
  });
  return profile ? mapProfileToRecord(profile) : null;
}

export async function getCustomerLoyaltyByPhone(
  rawPhone: string
): Promise<CustomerLoyaltyRecord | null> {
  await ensureFulfillmentSchema();
  const normalized = rawPhone.replace(/\D/g, "");
  if (normalized.length < 9) return null;

  const profile = await prisma.customerProfile.findFirst({
    where: { OR: [{ phone: rawPhone.trim() }, { phone: normalized }] },
    include: { PointTransactions: { orderBy: { createdAt: "desc" }, take: 25 } },
  });
  return profile ? mapProfileToRecord(profile) : null;
}
