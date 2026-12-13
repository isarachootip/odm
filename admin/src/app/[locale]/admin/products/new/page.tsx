import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ensureCatalogBranchSchema } from "@/lib/ensure-schema";
import { ProductForm } from "@/components/admin/ProductForm";
import { createProduct } from "@/actions/admin-product";

export const dynamic = "force-dynamic";

export default async function AddProductPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return <div className="p-8">Unauthorized</div>;

  await ensureCatalogBranchSchema();
  const [categories, branches] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.branch.findMany({
      orderBy: { code: "asc" },
      select: { id: true, name: true, code: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Add New Product</h1>
      <ProductForm categories={categories} branches={branches} action={createProduct} />
    </div>
  );
}
