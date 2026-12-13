import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock } from "lucide-react";
import { getPromotionStatus, type PromotionDTO } from "@/lib/promotion-rules";
import { CampaignSkuCard } from "./CampaignSkuCard";

interface CampaignLandingViewProps {
  promotion: PromotionDTO;
  locale: string;
}

function formatPeriod(start: string | null, end: string | null, locale: string): string | null {
  const tag = locale === "en" ? "en-US" : "th-TH";
  const fmt = (iso: string | null): string | null => {
    if (!iso) return null;
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? null
      : d.toLocaleDateString(tag, { day: "numeric", month: "long", year: "2-digit" });
  };
  const s = fmt(start);
  const e = fmt(end);
  if (s && e) return `${s} – ${e}`;
  if (s) return `เริ่ม ${s}`;
  if (e) return `ถึง ${e}`;
  return null;
}

export function CampaignLandingView({ promotion, locale }: CampaignLandingViewProps) {
  const status = getPromotionStatus(promotion);
  const period = formatPeriod(promotion.startDate, promotion.endDate, locale);
  const lineUrl = promotion.lineOrderUrl?.trim() || "https://lin.ee/zHNI1PO";

  return (
    <div className="min-h-screen bg-[#FFF8EB] pb-24">
      <div className="container mx-auto px-4 pt-5 pb-2 max-w-5xl">
        <Link
          href="/promotions"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:text-orange-900"
        >
          <ArrowLeft className="w-4 h-4" /> กลับไปหน้าโปรโมชันทั้งหมด
        </Link>
      </div>

      <div className="container mx-auto px-4 max-w-5xl">
        <div className="relative overflow-hidden rounded-3xl bg-[#FFFDF7] border border-amber-200 shadow-xl">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-amber-400/50 via-orange-300/20 to-transparent" />

          <div className="relative z-10 px-5 sm:px-10 pt-8 pb-10 space-y-8">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="inline-block rounded-full bg-[#06C755] px-7 sm:px-12 py-3 text-white text-xl sm:text-3xl font-extrabold shadow-md tracking-tight">
                {promotion.bannerTitle || "สั่งอาหารล่วงหน้าผ่าน LINE"}
              </div>
              <Link
                href={lineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-base sm:text-xl font-bold text-slate-900 hover:text-[#06C755] transition-colors"
              >
                <span>สั่งล่วงหน้าได้เลย!</span>
                <span className="inline-flex items-center justify-center rounded-lg bg-[#06C755] px-2.5 py-1 text-xs font-extrabold text-white shadow-xs">
                  LINE
                </span>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {promotion.badgeText && (
                    <span className="inline-block rounded-full bg-[#D92D20] px-5 py-1.5 text-sm sm:text-base font-extrabold text-white shadow-sm">
                      {promotion.badgeText}
                    </span>
                  )}
                  {status === "SCHEDULED" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 text-blue-800 px-3 py-1 text-xs font-bold">
                      <Clock className="w-3.5 h-3.5" /> เปิดสั่งล่วงหน้า / เร็วๆ นี้
                    </span>
                  )}
                </div>

                <h1 className="text-3xl sm:text-5xl font-black text-slate-950 leading-tight">
                  {promotion.title}
                </h1>

                {period && (
                  <div className="inline-flex items-center gap-2 rounded-xl bg-orange-100/80 px-4 py-2 text-base sm:text-lg font-bold text-orange-900">
                    <Calendar className="w-5 h-5 text-orange-600" />
                    <span>เฉพาะวันที่ {period}</span>
                  </div>
                )}

                {promotion.subtitle && (
                  <p className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                    {promotion.subtitle}
                  </p>
                )}

                {promotion.description && (
                  <p className="text-base sm:text-lg text-slate-700 whitespace-pre-line leading-relaxed">
                    {promotion.description}
                  </p>
                )}

                <div className="pt-2 flex flex-wrap gap-3">
                  <Link
                    href={lineUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#06C755] hover:bg-[#05b34c] text-white font-bold px-6 py-3 text-sm sm:text-base shadow-md transition-transform hover:scale-[1.02]"
                  >
                    สั่งล่วงหน้าผ่าน LINE
                  </Link>
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-2 rounded-full bg-orange-600 hover:bg-orange-700 text-white font-bold px-6 py-3 text-sm sm:text-base shadow-md transition-colors"
                  >
                    ดูเมนูทั้งหมด
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                {promotion.items.length > 0 ? (
                  <div className="rounded-3xl bg-white/95 p-4 sm:p-5 shadow-xl border border-amber-100 space-y-4">
                    {promotion.items.map((item, idx) => (
                      <CampaignSkuCard
                        key={item.id}
                        item={item}
                        index={idx}
                        promotionId={promotion.id}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="relative w-full aspect-square rounded-3xl overflow-hidden shadow-xl border border-amber-100 bg-white">
                    <Image
                      src={promotion.imageUrl}
                      alt={promotion.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {promotion.footerText && (
            <div className="relative z-10 bg-[#FFE49A] border-t border-amber-300 px-6 py-4 text-center text-lg sm:text-2xl font-extrabold text-slate-900">
              {promotion.footerText}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
