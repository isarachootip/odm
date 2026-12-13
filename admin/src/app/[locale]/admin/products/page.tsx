import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ensureCatalogBranchSchema } from "@/lib/ensure-schema";
import { resolveAdminScopedBranchId } from "@/lib/branch-catalog-visibility";
import { ProductManagementClient } from "@/components/admin/ProductManagementClient";
import type { ProductListItem } from "@/components/admin/ProductTableRow";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage(props: {
  searchParams: Promise<{ branchId?: string }>;
}) {
  const session = await auth();
  const role = session?.user?.role ?? "";
  if (!["ADMIN", "SUPERVISOR", "STAFF"].includes(role)) {
    return <div className="p-8">Unauthorized</div>;
  }

  await ensureCatalogBranchSchema();
  const searchParams = await props.searchParams;
  const isAdmin = role === "ADMIN";
  const selectedBranchId = resolveAdminScopedBranchId(session?.user, searchParams.branchId);

  const [branches, products, categories] = await Promise.all([
    prisma.branch.findMany({ orderBy: { code: "asc" } }),
    prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        Category: {
          select: {
            id: true,
            name: true,
            isActive: true,
            branchConfigs: {
              select: { branchId: true, isActive: true },
            },
          },
        },
        branchConfigs: {
          select: { branchId: true, isActive: true },
        },
      },
    }),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const matchedBranch = selectedBranchId
    ? branches.find((b) => b.id === selectedBranchId) ?? null
    : null;

  const serializedProducts: ProductListItem[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    price: Number(p.price),
    images: p.images,
    categoryId: p.categoryId,
    isActive: p.isActive,
    category: p.Category
      ? {
          id: p.Category.id,
          name: p.Category.name,
          isActive: p.Category.isActive,
          branchConfigs: p.Category.branchConfigs,
        }
      : null,
    branchConfigs: p.branchConfigs,
  }));

  return (
    <ProductManagementClient
      initialProducts={serializedProducts}
      categories={categories}
      branches={branches}
      isAdmin={isAdmin}
      selectedBranchId={matchedBranch?.id ?? null}
      selectedBranchLabel={
        matchedBranch ? `${matchedBranch.name} (${matchedBranch.code})` : null
      }
    />
  );
}
