import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ensureCatalogBranchSchema } from "@/lib/ensure-schema";
import { redirect } from "next/navigation";
import EditCategoryClient from "@/components/admin/CategoryEditForm";

export const dynamic = "force-dynamic";

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return <div className="p-8">Unauthorized</div>;

  await ensureCatalogBranchSchema();
  const { id } = await params;

  const [category, branches] = await Promise.all([
    prisma.category.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        slug: true,
        image: true,
        isActive: true,
        branchConfigs: { select: { branchId: true, isActive: true } },
      },
    }),
    prisma.branch.findMany({
      orderBy: { code: "asc" },
      select: { id: true, name: true, code: true },
    }),
  ]);

  if (!category) {
    redirect("/admin/categories");
  }

  return <EditCategoryClient category={category} branches={branches} />;
}
