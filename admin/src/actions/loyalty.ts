"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import {
  adjustCustomerPoints,
  redeemCustomerReward,
  type PointMutationResult,
} from "@/lib/loyalty-service";

function isStaffRole(role: string | undefined): boolean {
  return role === "ADMIN" || role === "STAFF" || role === "SUPERVISOR";
}

export async function adminRedeemCustomerReward(
  customerProfileId: string,
  note?: string
): Promise<PointMutationResult> {
  const session = await auth();
  if (!isStaffRole(session?.user?.role)) {
    return { success: false, error: "Unauthorized" };
  }

  if (!customerProfileId.trim()) {
    return { success: false, error: "ไม่พบรหัสลูกค้า" };
  }

  const result = await redeemCustomerReward({ customerProfileId, note });
  if (result.success) {
    revalidatePath("/admin/customers");
    revalidatePath(`/admin/customers/${customerProfileId}`);
  }
  return result;
}

export async function adminAdjustCustomerPoints(
  customerProfileId: string,
  delta: number,
  note?: string
): Promise<PointMutationResult> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return { success: false, error: "เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้นที่ปรับแต้มเองได้" };
  }

  if (!customerProfileId.trim()) {
    return { success: false, error: "ไม่พบรหัสลูกค้า" };
  }

  const result = await adjustCustomerPoints({
    customerProfileId,
    delta,
    note,
  });
  if (result.success) {
    revalidatePath("/admin/customers");
    revalidatePath(`/admin/customers/${customerProfileId}`);
  }
  return result;
}
