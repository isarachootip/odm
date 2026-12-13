import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ensureCatalogBranchSchema } from "@/lib/ensure-schema";
import EditCategoryClient from "@/components/admin/CategoryEditForm";

export const dynamic = "force-dynamic";

export default async function NewCategoryPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return <div className="p-8">Unauthorized</div>;

  await ensureCatalogBranchSchema();
  const branches = await prisma.branch.findMany({
    orderBy: { code: "asc" },
    select: { id: true, name: true, code: true },
  });

  return <EditCategoryClient branches={branches} />;
}
