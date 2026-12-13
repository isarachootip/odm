"use client";

import { Button } from "@/components/ui/button";

interface LineOaInviteCardProps {
  customerPhone: string;
  lineOaLink: string;
  description: string;
}

export function LineOaInviteCard({
  customerPhone,
  lineOaLink,
  description,
}: LineOaInviteCardProps) {
  return (
    <div className="w-full bg-slate-50 border border-slate-200 rounded-xl p-5 text-left space-y-3">
      <div className="flex items-center gap-2 font-bold text-green-700">
        <span className="text-xl">💬</span>
        <span>รับการแจ้งเตือนคิวผ่าน LINE!</span>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        {description}{" "}
        <strong className="text-slate-900">{customerPhone}</strong> ได้เลยครับ!
      </p>
      <a href={lineOaLink} target="_blank" rel="noreferrer" className="block pt-1">
        <Button className="w-full bg-[#06C755] hover:bg-[#05B34C] text-white h-10 font-bold">
          🟢 เพิ่มเพื่อนไลน์เพื่อรับการแจ้งเตือน
        </Button>
      </a>
    </div>
  );
}
