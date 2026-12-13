import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();

    if (session?.user?.role !== "ADMIN") {
        // Fallback if middleware misses it or for static generation safety
        redirect("/");
    }

    return (
        <div className="flex min-h-screen flex-col md:flex-row bg-white">
            <AdminSidebar />

            {/* Admin Content */}
            <main className="flex-1 bg-white p-4 sm:p-6 md:p-8 overflow-x-hidden">
                {children}
            </main>
        </div>
    );
}
