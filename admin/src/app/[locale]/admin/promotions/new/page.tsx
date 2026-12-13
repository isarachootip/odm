import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PromotionForm } from "@/components/admin/PromotionForm";

export const dynamic = "force-dynamic";

export default async function NewPromotionPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return <div className="p-6 text-red-600 font-semibold">Unauthorized</div>;
  }

  const [rawBranches, rawProducts] = await Promise.all([
    prisma.branch.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, lineChannelAccessToken: true },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, price: true, images: true },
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
    image: p.images[0] || "/placeholder.jpg",
  }));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">สร้างแคมเปญโปรโมชันใหม่</h1>
      <PromotionForm branches={branches} products={products} />
    </div>
  );
}
