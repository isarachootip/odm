import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { PromotionItemDTO } from "@/lib/promotion-rules";
import { buildCampaignProductHref } from "@/lib/campaign-pricing";

interface CampaignSkuCardProps {
  item: PromotionItemDTO;
  index: number;
  promotionId: string;
}

export function CampaignSkuCard({ item, index, promotionId }: CampaignSkuCardProps) {
  const hasDiscount = item.promoPrice < item.regularPrice;

  return (
    <Link
      href={buildCampaignProductHref(item.productId, promotionId)}
      className="group block rounded-2xl border border-orange-100 bg-white p-3.5 shadow-sm hover:shadow-md hover:border-orange-300 transition-all"
    >
      <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 mb-3">
        <Image
          src={item.productImage}
          alt={item.productName}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 group-hover:text-orange-600 transition-colors leading-snug">
            {index + 1}. {item.productName}
          </h3>
          <div className="flex items-baseline gap-2.5">
            {hasDiscount && (
              <span className="text-lg sm:text-xl font-bold text-slate-400 line-through decoration-red-500 decoration-2">
                {item.regularPrice}.-
              </span>
            )}
            <span className="text-2xl sm:text-3xl font-black text-red-600">
              {item.promoPrice}.-
            </span>
          </div>
        </div>

        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-orange-600 group-hover:bg-orange-700 text-white text-xs font-bold px-3 py-1.5 flex-shrink-0 transition-colors">
          สั่งเลย
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}
