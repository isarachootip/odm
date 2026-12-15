import { prisma } from "../../../../lib/db";
import {
  checkProductAvailabilityByBranchCode,
  resolveBranchIdByCode,
} from "../../../../lib/branch-catalog-service";
import { resolveProductBranchPromotionPricing } from "../../../../lib/promotion-catalog-resolver";
import {
  getPromotionForLine,
  listActiveBranchCampaigns,
} from "../../../../lib/promotion-service";
import { getShopConfigForBranch } from "../../../../lib/shop-config";
import { evaluateShopOrderAvailability } from "../../../../lib/shop-availability";
import ProductForm from "../../../../components/webview/ProductForm";
import { notFound } from "next/navigation";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ userId?: string; branch?: string; promotionId?: string }>;
}

export default async function ProductPage(props: PageProps) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const { id } = params;
  const userId = searchParams.userId || "";
  const branchCode =
    searchParams.branch?.trim().toUpperCase() ||
    process.env.DEFAULT_BRANCH_CODE?.trim().toUpperCase() ||
    "HQ";
  const promotionId = searchParams.promotionId || undefined;

  const [shopConfig, availability] = await Promise.all([
    getShopConfigForBranch({ branchCode }),
    checkProductAvailabilityByBranchCode(id, branchCode),
  ]);

  const shopAvailability = evaluateShopOrderAvailability(shopConfig);
  if (!shopAvailability.canOrder) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-red-200 p-6 text-center shadow-sm space-y-3">
          <div className="text-3xl">{shopAvailability.reason === "BUSY" ? "⏳" : "😴"}</div>
          <h1 className="text-lg font-bold text-gray-900">
            {shopAvailability.title || "ขออภัย ขณะนี้ร้านปิดรับออเดอร์ชั่วคราว"}
          </h1>
          <p className="text-sm text-gray-600 whitespace-pre-line">
            {shopAvailability.message}
          </p>
        </div>
      </div>
    );
  }

  if (!availability.exists) {
    notFound();
  }

  if (!availability.available) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-gray-200 p-6 text-center shadow-sm space-y-3">
          <div className="text-3xl">🙏</div>
          <h1 className="text-lg font-bold text-gray-900">
            ขออภัย เมนูนี้ปิดจำหน่ายชั่วคราว
          </h1>
          <p className="text-sm text-gray-600">
            เมนู &ldquo;{availability.productName}&rdquo; ยังไม่พร้อมให้บริการในสาขานี้ขณะนี้ กรุณาเลือกเมนูอื่นใน LINE แชทได้เลยค่ะ
          </p>
        </div>
      </div>
    );
  }

  const branchId = await resolveBranchIdByCode(branchCode);
  const [product, explicitCampaign, activeCampaigns] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    getPromotionForLine(promotionId),
    listActiveBranchCampaigns(branchId),
  ]);

  if (!product) {
    notFound();
  }

  const pricing = resolveProductBranchPromotionPricing({
    product,
    activeCampaigns,
    explicitCampaign,
    branchId,
  });

  return (
    <ProductForm
      product={product}
      userId={userId}
      branchCode={branchCode}
      promotionId={pricing.appliedPromotion?.id}
      promotionTitle={pricing.appliedPromotion?.title}
      promotionStatus={pricing.appliedPromotion?.status}
      resolvedEffectivePrice={pricing.effectivePrice}
      resolvedRegularPrice={pricing.regularPrice}
      resolvedIsOnPromotion={pricing.isOnPromotion}
    />
  );
}
