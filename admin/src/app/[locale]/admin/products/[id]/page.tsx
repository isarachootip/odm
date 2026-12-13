import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ensureCatalogBranchSchema } from "@/lib/ensure-schema";
import { ProductForm } from "@/components/admin/ProductForm";
import { updateProduct } from "@/actions/admin-product";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return <div className="p-8">Unauthorized</div>;

  await ensureCatalogBranchSchema();
  const { id } = await params;

  const [product, categories, branches] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        variants: true,
        branchConfigs: { select: { branchId: true, isActive: true } },
      },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.branch.findMany({
      orderBy: { code: "asc" },
      select: { id: true, name: true, code: true },
    }),
  ]);

  if (!product) notFound();

  const updateAction = updateProduct.bind(null, product.id);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Edit Product</h1>
      <ProductForm
        categories={categories}
        branches={branches}
        product={product}
        action={updateAction}
      />
    </div>
  );
}
