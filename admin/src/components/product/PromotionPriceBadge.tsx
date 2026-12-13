import { Tag, Clock } from "lucide-react";

interface PromotionPriceBadgeProps {
  title: string;
  status?: "ACTIVE" | "SCHEDULED";
}

export function PromotionPriceBadge({ title, status }: PromotionPriceBadgeProps) {
  return (
    <div className="mb-2 inline-flex flex-wrap items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-800">
      <span className="inline-flex items-center gap-1 text-red-600">
        <Tag className="h-3.5 w-3.5" />
        ราคาโปรโมชัน: {title}
      </span>
      {status === "SCHEDULED" && (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
          <Clock className="h-3 w-3" />
          สั่งล่วงหน้า
        </span>
      )}
    </div>
  );
}
