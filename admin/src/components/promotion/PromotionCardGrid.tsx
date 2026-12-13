import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Calendar, Clock, Sparkles } from "lucide-react";
import { getPromotionStatus, type PromotionDTO } from "@/lib/promotion-rules";
import { appendPromotionIdToActionUrl, buildCampaignProductHref } from "@/lib/campaign-pricing";

interface PromotionCardGridProps {
  promotions: readonly PromotionDTO[];
  locale: string;
}

function formatPeriod(start: string | null, end: string | null, locale: string): string | null {
  const tag = locale === "en" ? "en-US" : "th-TH";
  const fmt = (iso: string | null): string | null => {
    if (!iso) return null;
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? null
      : d.toLocaleDateString(tag, { day: "numeric", month: "short", year: "2-digit" });
  };
  const s = fmt(start);
  const e = fmt(end);
  if (s && e) return `${s} – ${e}`;
  if (s) return locale === "en" ? `From ${s}` : `เริ่ม ${s}`;
  if (e) return locale === "en" ? `Until ${e}` : `ถึง ${e}`;
  return null;
}

export function PromotionCardGrid({ promotions, locale }: PromotionCardGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {promotions.map((promo) => {
        const rawHref = promo.actionUrl?.trim() || `/promotions/${promo.id}`;
        const href = appendPromotionIdToActionUrl(rawHref, promo.id);
        const isExternal = /^https?:\/\//i.test(href);
        const period = formatPeriod(promo.startDate, promo.endDate, locale);
        const status = getPromotionStatus(promo);

        return (
          <article
            key={promo.id}
            className="group bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
          >
            <Link
              href={href}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
              className="relative w-full aspect-square bg-slate-100 overflow-hidden block"
            >
              <Image
                src={promo.imageUrl}
                alt={promo.title}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                {promo.badgeText && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-600 text-white text-xs font-bold px-3 py-1 shadow-md">
                    <Sparkles className="w-3.5 h-3.5" />
                    {promo.badgeText}
                  </span>
                )}
                {status === "SCHEDULED" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 text-white text-xs font-bold px-3 py-1 shadow-md">
                    <Clock className="w-3.5 h-3.5" />
                    {locale === "en" ? "Upcoming" : "เร็วๆ นี้ / สั่งล่วงหน้า"}
                  </span>
                )}
              </div>
            </Link>

            <div className="p-5 flex-1 flex flex-col">
              <h3 className="text-lg font-bold text-slate-900 leading-snug mb-1 group-hover:text-orange-600 transition-colors">
                {promo.title}
              </h3>
              {promo.subtitle && (
                <p className="text-sm font-medium text-orange-700 mb-2">{promo.subtitle}</p>
              )}

              {promo.items.length > 0 && (
                <div className="flex flex-wrap gap-1.5 my-2">
                  {promo.items.map((item) => (
                    <Link
                      key={item.id}
                      href={buildCampaignProductHref(item.productId, promo.id)}
                      className="text-xs bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 rounded-md px-2 py-0.5 font-semibold transition-colors"
                    >
                      {item.productName} ฿{item.promoPrice}
                    </Link>
                  ))}
                </div>
              )}

              {promo.description && (
                <p className="text-sm text-slate-600 line-clamp-2 mb-3">{promo.description}</p>
              )}

              <div className="mt-auto space-y-3 pt-3 border-t border-slate-100">
                {period && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-orange-500" />
                    <span>{period}</span>
                  </div>
                )}
                <Link
                  href={href}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer" : undefined}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm py-2.5 px-4 transition-colors"
                >
                  <span>{promo.actionLabel || (locale === "en" ? "View Campaign" : "ดูรายละเอียดแคมเปญ")}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
