import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { listAllPromotions } from "@/lib/promotion-service";
import { PromotionListClient } from "@/components/admin/PromotionListClient";

export const dynamic = "force-dynamic";

export default async function AdminPromotionsPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return <div className="p-6 text-red-600 font-semibold">Unauthorized</div>;
  }

  const [promotions, rawBranches] = await Promise.all([
    listAllPromotions(),
    prisma.branch.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, lineChannelAccessToken: true },
    }),
  ]);

  const branches = rawBranches.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    hasLineToken: Boolean(b.lineChannelAccessToken?.trim()),
  }));

  return <PromotionListClient promotions={promotions} branches={branches} />;
}
