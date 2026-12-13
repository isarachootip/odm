import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PromotionForm } from "@/components/admin/PromotionForm";

export const dynamic = "force-dynamic";

export default async function NewPromotionPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return <div className="p-6 text-red-600 font-semibold">Unauthorized</div>;
  }

  const rawBranches = await prisma.branch.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, code: true, lineChannelAccessToken: true },
  });

  const branches = rawBranches.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    hasLineToken: Boolean(b.lineChannelAccessToken?.trim()),
  }));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">เพิ่มโปรโมชันใหม่</h1>
      <PromotionForm branches={branches} />
    </div>
  );
}
