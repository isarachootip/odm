import { auth } from "@/auth";
import {
  getEffectiveShopConfig,
  listShopConfigBranches,
} from "@/lib/shop-config-service";
import ShopConfigClient from "@/components/admin/ShopConfigClient";

export default async function ShopConfigPage() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return <div>Unauthorized</div>;
  }

  const [{ branches, overrideBranchIds }, globalResult] = await Promise.all([
    listShopConfigBranches(),
    getEffectiveShopConfig({ branchId: null }),
  ]);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">ตั้งค่าร้านค้า (Shop Configuration)</h1>
      <ShopConfigClient
        initialConfig={globalResult.config}
        branches={branches}
        initialOverrideBranchIds={overrideBranchIds}
      />
    </div>
  );
}
