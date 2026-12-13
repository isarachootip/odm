import { prisma } from "@/lib/prisma";

const ALTER_ORDER_SQL = `
ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "packagingFee" DECIMAL(65,30) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "deliveryFee" DECIMAL(65,30) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "riderName" TEXT,
  ADD COLUMN IF NOT EXISTS "riderPhone" TEXT,
  ADD COLUMN IF NOT EXISTS "riderStatus" TEXT DEFAULT 'PENDING'
`;

const ALTER_SHOP_CONFIG_SQL = `
ALTER TABLE "ShopConfig"
  ADD COLUMN IF NOT EXISTS "branchId" TEXT,
  ADD COLUMN IF NOT EXISTS "isDineInEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "isTableBookingEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "isTakeawayEnabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "packagingFeeType" TEXT NOT NULL DEFAULT 'PER_ORDER',
  ADD COLUMN IF NOT EXISTS "packagingFeeAmount" DECIMAL(65,30) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "freePackagingMinOrder" DECIMAL(65,30) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "isDeliveryEnabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "deliveryFeeFlat" DECIMAL(65,30) NOT NULL DEFAULT 50,
  ADD COLUMN IF NOT EXISTS "freeDeliveryThreshold" DECIMAL(65,30) DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS "riderDispatchMode" TEXT NOT NULL DEFAULT 'INTERNAL_LINE',
  ADD COLUMN IF NOT EXISTS "riderLineGroupId" TEXT,
  ADD COLUMN IF NOT EXISTS "isPreorderEnabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "preorderMinDaysAhead" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "preorderMaxDaysAhead" INTEGER NOT NULL DEFAULT 7
`;

let schemaSyncPromise: Promise<void> | null = null;

/**
 * Idempotently ensures new fulfillment columns exist on Order and ShopConfig.
 * Prevents production crashes when Coolify deploys new Prisma Client code
 * before manual `prisma db push` has been run.
 */
export async function ensureFulfillmentSchema(): Promise<void> {
  if (!schemaSyncPromise) {
    schemaSyncPromise = (async () => {
      await prisma.$executeRawUnsafe(ALTER_ORDER_SQL);
      await prisma.$executeRawUnsafe(ALTER_SHOP_CONFIG_SQL);
    })().catch((err: unknown) => {
      schemaSyncPromise = null;
      console.error("[ensureFulfillmentSchema] Failed to sync schema:", err);
      throw err;
    });
  }

  return schemaSyncPromise;
}
