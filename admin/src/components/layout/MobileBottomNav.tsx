"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, UtensilsCrossed, Clock, ShoppingCart, Megaphone } from "lucide-react";
import { useCart } from "@/context/CartContext";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { toggleCart, cartCount } = useCart();

  // Hide mobile bottom nav on admin routes to prevent overlapping with admin layout
  if (pathname.includes("/admin")) {
    return null;
  }

  const isActive = (path: string) => {
    if (path === "/" && (pathname === "/" || pathname === "/th" || pathname === "/en")) {
      return true;
    }
    return pathname.endsWith(path) || pathname.includes(path);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 md:hidden pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
      <nav className="flex items-center justify-around h-16 px-2">
        {/* Home */}
        <Link
          href="/"
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
            isActive("/") && !isActive("/products") && !isActive("/promotions") && !isActive("/tracker")
              ? "text-orange-600 font-bold"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <Home className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] leading-tight">หน้าแรก</span>
        </Link>

        {/* Menu / Products */}
        <Link
          href="/products"
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
            isActive("/products")
              ? "text-orange-600 font-bold"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <UtensilsCrossed className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] leading-tight">เมนูอาหาร</span>
        </Link>

        {/* Promotions */}
        <Link
          href="/promotions"
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
            isActive("/promotions")
              ? "text-orange-600 font-bold"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <Megaphone className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] leading-tight">โปรโมชัน</span>
        </Link>

        {/* Cart Button (Trigger Drawer) */}
        <button
          type="button"
          onClick={toggleCart}
          className="flex flex-col items-center justify-center flex-1 py-1 relative text-slate-500 hover:text-slate-900 transition-colors"
          aria-label="ตะกร้าสินค้า"
        >
          <div className="relative">
            <div className="bg-orange-500 text-white p-2 rounded-full shadow-md -mt-5 border-2 border-white">
              <ShoppingCart className="w-5 h-5" />
            </div>
            {cartCount > 0 && (
              <span className="absolute -top-6 -right-1 bg-red-600 text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center shadow-sm">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </div>
          <span className="text-[10px] leading-tight mt-0.5 font-medium text-orange-600">ตะกร้า</span>
        </button>

        {/* Order Tracker */}
        <Link
          href="/tracker"
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
            isActive("/tracker")
              ? "text-orange-600 font-bold"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <Clock className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] leading-tight">ติดตามคิว</span>
        </Link>

        {/* LINE Contact */}
        <Link
          href="https://lin.ee/zHNI1PO"
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center flex-1 py-1 text-slate-500 hover:text-emerald-600 transition-colors"
        >
          <div className="w-5 h-5 mb-0.5 flex items-center justify-center">
            <svg className="w-4 h-4 fill-current text-[#06C755]" viewBox="0 0 24 24">
              <path d="M24 10.304c0-5.369-5.383-9.738-12-9.738-6.616 0-12 4.369-12 9.738 0 4.814 4.269 8.846 10.036 9.608.391.084.922.258 1.057.592.121.303.079.778.038 1.084l-.171 1.027c-.052.307-.252 1.2.107 1.64.358.442.955.143 1.328-.101.372-.245 5.998-3.521 8.188-6.027 1.503-1.637 2.566-3.834 2.566-6.196zm-16.711 3.51h-1.92v-5.267c0-.281-.228-.508-.507-.508s-.508.227-.508.508v5.775c0 .28.228.508.508.508h2.427c.28 0 .507-.228.507-.508s-.227-.508-.507-.508zm2.937-5.775c-.28 0-.508.227-.508.508v5.775c0 .28.228.508.508.508s.508-.228.508-.508v-5.775c0-.281-.228-.508-.508-.508zm4.331 0c-.22 0-.411.144-.476.353l-1.986 5.435c-.097.265.041.558.307.654.264.095.556-.042.652-.307l.385-1.053h2.235l.384 1.053c.074.204.266.331.469.331.061 0 .123-.011.183-.033.266-.097.404-.389.307-.654l-1.986-5.435c-.066-.209-.257-.353-.478-.353zm-.745 3.992l.745-2.039.745 2.039h-1.49zm5.549-1.391c0-.281-.228-.508-.508-.508h-2.148v-1.583h2.148c.28 0 .508-.227.508-.508s-.228-.508-.508-.508h-2.656c-.28 0-.507.227-.507.508v5.775c0 .28.227.508.507.508h2.656c.28 0 .508-.228.508-.508s-.228-.508-.508-.508h-2.148v-2.083h2.148c.28 0 .508-.228.508-.508z"/>
            </svg>
          </div>
          <span className="text-[10px] leading-tight text-[#06C755] font-semibold">LINE</span>
        </Link>
      </nav>
    </div>
  );
}
