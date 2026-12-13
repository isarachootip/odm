import { auth } from "@/auth";
import { TablesClient } from "@/components/admin/TablesClient";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function TablesPage() {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return <div className="p-8">Unauthorized</div>;

    const initialTables = await prisma.diningTable.findMany({
        orderBy: { createdAt: "asc" }
    });

    return <TablesClient initialTables={initialTables} />;
}
