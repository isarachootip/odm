"use client";

import Image from "next/image";
import type { PromotionDTO } from "@/lib/promotion-rules";
import type { LinePromotionFormat } from "@/lib/line-promotion-types";
import { LINE_IMAGE_CAROUSEL_LABEL_MAX } from "@/lib/line-promotion-builder";

interface LinePromotionPreviewProps {
  promotions: readonly PromotionDTO[];
  format: LinePromotionFormat;
}

export function LinePromotionPreview({ promotions, format }: LinePromotionPreviewProps) {
  return (
    <div className="rounded-xl bg-[#8CABD9] p-3 overflow-x-auto">
      <div className="text-[11px] text-white/90 font-medium mb-2">
        ตัวอย่างในห้องแชท LINE ({format === "image_carousel" ? "Image Carousel" : "Flex Carousel"})
      </div>
      <div className="flex gap-2.5 pb-1">
        {promotions.map((promo) => {
          const shortLabel = Array.from(promo.actionLabel || "คลิก")
            .slice(0, LINE_IMAGE_CAROUSEL_LABEL_MAX)
            .join("");

          if (format === "image_carousel") {
            return (
              <div
                key={promo.id}
                className="relative w-40 h-40 flex-shrink-0 rounded-xl overflow-hidden bg-slate-900 shadow-md"
              >
                <Image src={promo.imageUrl} alt={promo.title} fill className="object-cover" />
                <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 bg-black/60 text-white text-xs font-medium px-4 py-1 rounded-full whitespace-nowrap">
                  {shortLabel}
                </div>
              </div>
            );
          }

          return (
            <div
              key={promo.id}
              className="w-44 flex-shrink-0 rounded-xl overflow-hidden bg-white shadow-md flex flex-col"
            >
              <div className="relative w-full aspect-square bg-slate-100">
                <Image src={promo.imageUrl} alt={promo.title} fill className="object-cover" />
              </div>
              <div className="p-2.5 flex-1 space-y-1">
                {promo.badgeText && (
                  <p className="text-[10px] font-bold text-orange-600 uppercase truncate">
                    {promo.badgeText}
                  </p>
                )}
                <p className="text-xs font-bold text-slate-900 line-clamp-2">{promo.title}</p>
                {promo.subtitle && (
                  <p className="text-[11px] text-slate-600 line-clamp-1">{promo.subtitle}</p>
                )}
              </div>
              <div className="px-2.5 pb-2.5">
                <div className="w-full py-1.5 rounded-md bg-orange-600 text-white text-center text-xs font-semibold">
                  {promo.actionLabel || "คลิก"}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
