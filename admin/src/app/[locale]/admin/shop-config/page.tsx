import { auth } from "@/auth";
import {
  getEffectiveShopConfig,
  listShopConfigBranches,
  resolveDefaultStorefrontBranch,
} from "@/lib/shop-config-service";
import ShopConfigClient from "@/components/admin/ShopConfigClient";

export default async function ShopConfigPage() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return <div>Unauthorized</div>;
  }

  const [{ branches, overrideBranchIds }, defaultBranch] = await Promise.all([
    listShopConfigBranches(),
    resolveDefaultStorefrontBranch(),
  ]);

  const initialBranchId = defaultBranch?.id ?? null;
  const initialResult = await getEffectiveShopConfig(
    initialBranchId ? { branchId: initialBranchId } : { branchId: null }
  );

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">ตั้งค่าร้านค้า (Shop Configuration)</h1>
      <ShopConfigClient
        initialConfig={initialResult.config}
        branches={branches}
        initialOverrideBranchIds={overrideBranchIds}
        initialSelectedBranchId={initialBranchId}
        initialIsCustomOverride={initialResult.isCustomOverride}
      />
    </div>
  );
}
