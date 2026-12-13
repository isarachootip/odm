import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { listAllPromotions } from "@/lib/promotion-service";
import { PromotionListClient } from "@/components/admin/PromotionListClient";
import { PromotionProductLinker } from "@/components/admin/PromotionProductLinker";

export const dynamic = "force-dynamic";

export default async function AdminPromotionsPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return <div className="p-6 text-red-600 font-semibold">Unauthorized</div>;
  }

  const [promotions, rawBranches, rawProducts] = await Promise.all([
    listAllPromotions(),
    prisma.branch.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, lineChannelAccessToken: true },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        price: true,
        promotionPrice: true,
        promotionStart: true,
        promotionEnd: true,
      },
    }),
  ]);

  const branches = rawBranches.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    hasLineToken: Boolean(b.lineChannelAccessToken?.trim()),
  }));

  const products = rawProducts.map((p) => ({
    id: p.id,
    name: p.name,
    price: Number(p.price),
    promotionPrice: p.promotionPrice !== null ? Number(p.promotionPrice) : null,
    promotionStart: p.promotionStart ? p.promotionStart.toISOString() : null,
    promotionEnd: p.promotionEnd ? p.promotionEnd.toISOString() : null,
  }));

  return (
    <div className="space-y-8">
      <PromotionListClient promotions={promotions} branches={branches} />
      <PromotionProductLinker products={products} />
    </div>
  );
}
