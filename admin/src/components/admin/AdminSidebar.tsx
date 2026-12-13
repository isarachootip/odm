"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Package, 
  Users, 
  Settings, 
  Monitor, 
  BookOpen, 
  UtensilsCrossed, 
  Menu, 
  X,
  ArrowLeft,
  Megaphone
} from "lucide-react";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, roles: ["ADMIN", "SUPERVISOR", "STAFF"] },
  { href: "/admin/orders", label: "Orders", icon: Package, roles: ["ADMIN", "SUPERVISOR", "STAFF"] },
  { href: "/admin/queue", label: "Queue Monitor", icon: Monitor, roles: ["ADMIN", "SUPERVISOR", "STAFF"] },
  { href: "/admin/products", label: "Products", icon: ShoppingBag, roles: ["ADMIN", "SUPERVISOR", "STAFF"] },
  { href: "/admin/categories", label: "Categories", icon: Package, roles: ["ADMIN", "SUPERVISOR", "STAFF"] },
  { href: "/admin/users", label: "Users", icon: Users, roles: ["ADMIN", "SUPERVISOR"] },
  { href: "/admin/banners", label: "Banners", icon: Monitor, roles: ["ADMIN"] },
  { href: "/admin/promotions", label: "Promotions (โปรโมชัน)", icon: Megaphone, roles: ["ADMIN"] },
  { href: "/admin/customers", label: "Customers", icon: Users, roles: ["ADMIN"] },
  { href: "/admin/evaluations", label: "Evaluations", icon: Settings, roles: ["ADMIN"] },
  { href: "/admin/bank", label: "Payment Settings", icon: Settings, roles: ["ADMIN"] },
  { href: "/admin/shop-config", label: "Shop Config", icon: Settings, roles: ["ADMIN"] },
  { href: "/admin/branches", label: "Branches", icon: Settings, roles: ["ADMIN"] },
  { href: "/admin/tables", label: "Tables (จัดการโต๊ะ)", icon: UtensilsCrossed, roles: ["ADMIN", "SUPERVISOR", "STAFF"] },
  { href: "/admin/km", label: "KM & System Manual", icon: BookOpen, isKm: true, roles: ["ADMIN", "SUPERVISOR", "STAFF"] },
];

interface AdminSidebarProps {
  userRole: string;
}

export function AdminSidebar({ userRole }: AdminSidebarProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(userRole));

  const isActive = (href: string) => {
    if (href === "/admin") {
      return pathname === "/admin" || pathname === "/th/admin" || pathname === "/en/admin";
    }
    return pathname.includes(href);
  };

  return (
    <>
      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200 sticky top-0 z-40">
        <div>
          <h2 className="text-base font-bold text-slate-900 leading-tight">Admin Console</h2>
          <p className="text-[11px] text-slate-500">Odm Vidwa Management</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1.5 px-3 py-1.5"
          aria-label="Toggle Menu"
        >
          {isOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          <span className="text-xs font-semibold">{isOpen ? "ปิด" : "เมนู"}</span>
        </Button>
      </div>

      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="md:hidden fixed inset-0 bg-black/40 z-40 transition-opacity"
        />
      )}

      {/* Sidebar (Desktop fixed/sticky, Mobile slide-out drawer) */}
      <aside
        className={`
          fixed md:static top-0 left-0 bottom-0 z-50 md:z-auto
          w-72 md:w-64 bg-white text-slate-900 border-r border-slate-200
          flex flex-col flex-shrink-0 min-h-screen
          transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full md:translate-x-0"}
        `}
      >
        {/* Header inside Sidebar */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Admin Console</h2>
            <p className="text-xs text-slate-500 mt-0.5">Odm Vidwa Management</p>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="md:hidden p-1 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
              >
                <Button
                  variant="ghost"
                  className={`w-full justify-start text-sm font-medium transition-colors ${
                    active
                      ? "bg-slate-900 text-white hover:bg-slate-800 hover:text-white"
                      : item.isKm
                      ? "text-emerald-700 bg-emerald-50/70 hover:text-emerald-900 hover:bg-emerald-100/90"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Icon
                    className={`mr-2.5 h-4 w-4 ${
                      active
                        ? "text-white"
                        : item.isKm
                        ? "text-emerald-600"
                        : "text-slate-500"
                    }`}
                  />
                  {item.label}
                </Button>
              </Link>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-200">
            <Link href="/" onClick={() => setIsOpen(false)}>
              <Button variant="outline" className="w-full justify-start text-xs font-semibold text-slate-700">
                <ArrowLeft className="mr-2 h-3.5 w-3.5" /> Back to Shop
              </Button>
            </Link>
          </div>
        </nav>
      </aside>
    </>
  );
}
