import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ensureCatalogBranchSchema } from "@/lib/ensure-schema";
import { resolveAdminScopedBranchId } from "@/lib/branch-catalog-visibility";
import {
  CategoryManagementClient,
  type CategoryListItem,
} from "@/components/admin/CategoryManagementClient";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage(props: {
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

  const [branches, categories] = await Promise.all([
    prisma.branch.findMany({ orderBy: { code: "asc" } }),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { Product: true } },
        branchConfigs: { select: { branchId: true, isActive: true } },
      },
    }),
  ]);

  const matchedBranch = selectedBranchId
    ? branches.find((b) => b.id === selectedBranchId) ?? null
    : null;

  const serializedCategories: CategoryListItem[] = categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    image: cat.image,
    isActive: cat.isActive,
    productCount: cat._count.Product,
    branchConfigs: cat.branchConfigs,
  }));

  return (
    <CategoryManagementClient
      categories={serializedCategories}
      branches={branches}
      isAdmin={isAdmin}
      selectedBranchId={matchedBranch?.id ?? null}
      selectedBranchLabel={
        matchedBranch ? `${matchedBranch.name} (${matchedBranch.code})` : null
      }
    />
  );
}
