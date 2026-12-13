import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { getPromotionById } from "@/lib/promotion-service";
import { PromotionForm } from "@/components/admin/PromotionForm";

export const dynamic = "force-dynamic";

interface EditPromotionPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditPromotionPage({ params }: EditPromotionPageProps) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return <div className="p-6 text-red-600 font-semibold">Unauthorized</div>;
  }

  const { id } = await params;
  const [promotion, rawBranches, rawProducts] = await Promise.all([
    getPromotionById(id),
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

  if (!promotion) notFound();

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
      <h1 className="text-2xl font-bold text-slate-900">แก้ไขแคมเปญ &amp; จัดการ SKU</h1>
      <PromotionForm initialData={promotion} branches={branches} products={products} />
    </div>
  );
}
