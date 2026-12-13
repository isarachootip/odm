import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

const ALLOWED_ADMIN_ROLES = new Set(["ADMIN", "SUPERVISOR", "STAFF"]);

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();
    const userRole = session?.user?.role ?? "";

    if (!ALLOWED_ADMIN_ROLES.has(userRole)) {
        redirect("/");
    }

    return (
        <div className="flex min-h-screen flex-col md:flex-row bg-white">
            <AdminSidebar userRole={userRole} />

            {/* Admin Content */}
            <main className="flex-1 bg-white p-4 sm:p-6 md:p-8 overflow-x-hidden">
                {children}
            </main>
        </div>
    );
}
