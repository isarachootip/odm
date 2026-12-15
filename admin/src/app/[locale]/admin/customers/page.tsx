import { auth } from "@/auth";
import { CustomersClient } from "@/components/admin/CustomersClient";
import type { AdminCustomerItem } from "@/lib/customer-list-helpers";
import { ensureFulfillmentSchema } from "@/lib/ensure-schema";
import { prisma as db } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return <div className="p-8">Unauthorized</div>;
  }

  await ensureFulfillmentSchema();

  const customers = await db.customerProfile.findMany({
    include: {
      _count: {
        select: { Orders: true },
      },
      Orders: {
        select: { total: true },
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

  const formattedCustomers: AdminCustomerItem[] = customers.map((customer) => ({
    id: customer.id,
    lineUserId: customer.lineUserId,
    nickname: customer.nickname,
    phone: customer.phone,
    department: customer.department,
    createdAt: customer.createdAt.toISOString(),
    updatedAt: customer.updatedAt.toISOString(),
    _count: {
      Order: customer._count.Orders,
    },
    totalSpent: customer.Orders.reduce(
      (sum, order) => sum + Number(order.total),
      0
    ),
  }));

  return <CustomersClient initialCustomers={formattedCustomers} />;
}
