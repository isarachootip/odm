import Link from "next/link";
import { Flame, Megaphone, ShoppingBag } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product/ProductCard";
import { PromotionCardGrid } from "@/components/promotion/PromotionCardGrid";
import { listDiscountedProducts, listPublicPromotions } from "@/lib/promotion-service";

export const dynamic = "force-dynamic";

export default async function PromotionsPage() {
  const [locale, t, promotions, discountedProducts] = await Promise.all([
    getLocale(),
    getTranslations("Promotions"),
    listPublicPromotions(),
    listDiscountedProducts(),
  ]);

  const hasContent = promotions.length > 0 || discountedProducts.length > 0;

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <section className="bg-gradient-to-r from-orange-600 via-amber-500 to-orange-500 text-white py-12 sm:py-16">
        <div className="container mx-auto px-4 text-center max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-sm px-4 py-1 text-xs font-bold tracking-wide uppercase">
            <Megaphone className="w-3.5 h-3.5" />
            {t("badge")}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {t("title")}
          </h1>
          <p className="text-sm sm:text-base text-orange-50">
            {t("subtitle")}
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 mt-10 space-y-14">
        {promotions.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <Flame className="w-6 h-6 text-orange-600" />
                {t("campaignsTitle")}
              </h2>
              <span className="text-xs font-semibold text-orange-700 bg-orange-100 px-3 py-1 rounded-full">
                {promotions.length} {t("itemsCount")}
              </span>
            </div>
            <PromotionCardGrid promotions={promotions} locale={locale} />
          </section>
        )}

        {discountedProducts.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <ShoppingBag className="w-6 h-6 text-orange-600" />
                {t("hotDealsTitle")}
              </h2>
              <Link href="/products">
                <Button variant="outline" size="sm" className="rounded-full text-orange-600 border-orange-200 hover:bg-orange-50">
                  {t("viewAllMenu")}
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
              {discountedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}

        {!hasContent && (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-4 shadow-sm">
            <Megaphone className="w-12 h-12 text-orange-400 mx-auto" />
            <h2 className="text-xl font-bold text-slate-900">{t("emptyTitle")}</h2>
            <p className="text-sm text-slate-500">{t("emptyDescription")}</p>
            <Link href="/products">
              <Button className="bg-orange-600 hover:bg-orange-700 text-white rounded-full px-6">
                {t("browseMenu")}
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
