import { auth } from "@/auth";
import { prisma as db } from "@/lib/prisma";
import { ensureFulfillmentSchema } from "@/lib/ensure-schema";
import { notFound } from "next/navigation";
import { CustomerDetailClient } from "@/components/admin/CustomerDetailClient";
import { CustomerLoyaltyPanel } from "@/components/admin/CustomerLoyaltyPanel";

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return <div className="p-8">Unauthorized</div>;

    await ensureFulfillmentSchema();
    const { id } = await params;
    const customer = await db.customerProfile.findUnique({
        where: { id: id },
        include: {
            PointTransactions: {
                orderBy: { createdAt: "desc" },
                take: 25,
            },
            Orders: { // Changed from Order to Orders due to schema difference
                include: {
                    items: {
                        include: {
                            Product: true
                        }
                    }
                },
                orderBy: {
                    createdAt: "desc"
                }
            }
        }
    });

    if (!customer) {
        notFound();
    }

    const loyaltyTransactions = customer.PointTransactions.map((tx) => ({
        id: tx.id,
        type: tx.type,
        delta: tx.delta,
        balanceAfter: tx.balanceAfter,
        note: tx.note,
        orderId: tx.orderId,
        createdAt: tx.createdAt.toISOString(),
    }));

    return (
        <div className="space-y-6">
            <div className="px-8 pt-6">
                <CustomerLoyaltyPanel
                    customerProfileId={customer.id}
                    initialPoints={customer.points}
                    initialTransactions={loyaltyTransactions}
                />
            </div>
            <CustomerDetailClient customer={customer} />
        </div>
    );
}
