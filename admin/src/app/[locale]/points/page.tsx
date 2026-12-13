import { auth } from "@/auth";
import { verifyLoyaltyToken } from "@/lib/loyalty-rules";
import {
  getCustomerLoyaltyByLineUserId,
  type CustomerLoyaltyRecord,
} from "@/lib/loyalty-service";
import { PointsDashboardClient } from "@/components/loyalty/PointsDashboardClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "สะสมแต้มสมาชิก - J-House",
  description: "ตรวจสอบคะแนนสะสมและสิทธิ์แลกอาหารฟรีของสมาชิก J-House",
};

interface PointsPageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function PointsPage({ searchParams }: PointsPageProps) {
  const params = await searchParams;
  const session = await auth();
  const hasLineLogin = Boolean(
    process.env.LINE_CLIENT_ID && process.env.LINE_CLIENT_SECRET
  );

  let initialRecord: CustomerLoyaltyRecord | null = null;
  let authSource: "line-session" | "line-token" | "guest" = "guest";
  let tokenError: string | null = null;

  if (params.token) {
    const verified = verifyLoyaltyToken(params.token);
    if (verified.valid) {
      initialRecord = await getCustomerLoyaltyByLineUserId(verified.lineUserId);
      authSource = "line-token";
    } else {
      tokenError =
        "ลิงก์บัตรสะสมแต้มหมดอายุหรือไม่ถูกต้อง กรุณาพิมพ์ 'สะสมแต้ม' ในแชท LINE เพื่อขอลิงก์ใหม่ครับ";
    }
  } else if (session?.user?.lineUserId) {
    initialRecord = await getCustomerLoyaltyByLineUserId(
      session.user.lineUserId
    );
    authSource = "line-session";
  }

  return (
    <div className="min-h-[70vh] bg-slate-50/70">
      <PointsDashboardClient
        initialRecord={initialRecord}
        authSource={authSource}
        hasLineLogin={hasLineLogin}
        tokenError={tokenError}
      />
    </div>
  );
}
