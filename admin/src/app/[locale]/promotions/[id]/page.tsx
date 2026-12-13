import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { getPromotionById } from "@/lib/promotion-service";
import { CampaignLandingView } from "@/components/promotion/CampaignLandingView";

export const dynamic = "force-dynamic";

interface CampaignPageProps {
  params: Promise<{ id: string }>;
}

export default async function CampaignDetailPage({ params }: CampaignPageProps) {
  const { id } = await params;
  const [locale, promotion] = await Promise.all([getLocale(), getPromotionById(id)]);

  if (!promotion || !promotion.isActive || promotion.archivedAt) {
    notFound();
  }

  return <CampaignLandingView promotion={promotion} locale={locale} />;
}
