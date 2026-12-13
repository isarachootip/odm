import { prisma } from "@/lib/prisma";

const SCHEMA_STATEMENTS: readonly string[] = [
  `ALTER TABLE "Order"
    ADD COLUMN IF NOT EXISTS "packagingFee" DECIMAL(65,30) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "deliveryFee" DECIMAL(65,30) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "riderName" TEXT,
    ADD COLUMN IF NOT EXISTS "riderPhone" TEXT,
    ADD COLUMN IF NOT EXISTS "riderStatus" TEXT DEFAULT 'PENDING',
    ADD COLUMN IF NOT EXISTS "slipImageHash" TEXT,
    ADD COLUMN IF NOT EXISTS "slipVerificationStatus" TEXT,
    ADD COLUMN IF NOT EXISTS "slipVerificationData" JSONB`,
  `CREATE INDEX IF NOT EXISTS "Order_slipImageHash_idx" ON "Order"("slipImageHash")`,
  `CREATE INDEX IF NOT EXISTS "Order_slipVerificationStatus_idx" ON "Order"("slipVerificationStatus")`,
  `ALTER TABLE "ShopConfig"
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
    ADD COLUMN IF NOT EXISTS "preorderMaxDaysAhead" INTEGER NOT NULL DEFAULT 7`,
  `ALTER TABLE "Category"
    ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true`,
  `CREATE INDEX IF NOT EXISTS "Category_isActive_idx" ON "Category"("isActive")`,
  `CREATE TABLE IF NOT EXISTS "ProductBranch" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProductBranch_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ProductBranch_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ProductBranch_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ProductBranch_productId_branchId_key" ON "ProductBranch"("productId", "branchId")`,
  `CREATE INDEX IF NOT EXISTS "ProductBranch_branchId_isActive_idx" ON "ProductBranch"("branchId", "isActive")`,
  `CREATE INDEX IF NOT EXISTS "ProductBranch_productId_idx" ON "ProductBranch"("productId")`,
  `CREATE TABLE IF NOT EXISTS "CategoryBranch" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CategoryBranch_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CategoryBranch_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CategoryBranch_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "CategoryBranch_categoryId_branchId_key" ON "CategoryBranch"("categoryId", "branchId")`,
  `CREATE INDEX IF NOT EXISTS "CategoryBranch_branchId_isActive_idx" ON "CategoryBranch"("branchId", "isActive")`,
  `CREATE INDEX IF NOT EXISTS "CategoryBranch_categoryId_idx" ON "CategoryBranch"("categoryId")`,
  `ALTER TABLE "CustomerProfile"
    ADD COLUMN IF NOT EXISTS "lineDisplayName" TEXT,
    ADD COLUMN IF NOT EXISTS "linePictureUrl" TEXT,
    ADD COLUMN IF NOT EXISTS "points" INTEGER NOT NULL DEFAULT 0`,
  `CREATE TABLE IF NOT EXISTS "PointTransaction" (
    "id" TEXT NOT NULL,
    "customerProfileId" TEXT NOT NULL,
    "lineUserId" TEXT NOT NULL,
    "orderId" TEXT,
    "type" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "balanceAfter" INTEGER NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PointTransaction_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PointTransaction_customerProfileId_fkey" FOREIGN KEY ("customerProfileId") REFERENCES "CustomerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "PointTransaction_orderId_type_key" ON "PointTransaction"("orderId", "type")`,
  `CREATE INDEX IF NOT EXISTS "PointTransaction_customerProfileId_createdAt_idx" ON "PointTransaction"("customerProfileId", "createdAt")`,
  `CREATE INDEX IF NOT EXISTS "PointTransaction_lineUserId_createdAt_idx" ON "PointTransaction"("lineUserId", "createdAt")`,
  `CREATE TABLE IF NOT EXISTS "Promotion" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "badgeText" TEXT,
    "description" TEXT,
    "imageUrl" TEXT NOT NULL,
    "actionLabel" TEXT NOT NULL DEFAULT 'คลิก',
    "actionUrl" TEXT,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "branchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Promotion_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Promotion_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS "Promotion_isActive_sortOrder_idx" ON "Promotion"("isActive", "sortOrder")`,
  `CREATE INDEX IF NOT EXISTS "Promotion_branchId_idx" ON "Promotion"("branchId")`,
  `ALTER TABLE "Promotion"
    ADD COLUMN IF NOT EXISTS "bannerTitle" TEXT,
    ADD COLUMN IF NOT EXISTS "footerText" TEXT,
    ADD COLUMN IF NOT EXISTS "lineOrderUrl" TEXT,
    ADD COLUMN IF NOT EXISTS "archivedAt" TIMESTAMP(3)`,
  `CREATE INDEX IF NOT EXISTS "Promotion_archivedAt_idx" ON "Promotion"("archivedAt")`,
  `CREATE TABLE IF NOT EXISTS "PromotionItem" (
    "id" TEXT NOT NULL,
    "promotionId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "promoPrice" DECIMAL(65,30) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PromotionItem_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PromotionItem_promotionId_fkey" FOREIGN KEY ("promotionId") REFERENCES "Promotion"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PromotionItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "PromotionItem_promotionId_productId_key" ON "PromotionItem"("promotionId", "productId")`,
  `CREATE INDEX IF NOT EXISTS "PromotionItem_promotionId_sortOrder_idx" ON "PromotionItem"("promotionId", "sortOrder")`,
  `CREATE INDEX IF NOT EXISTS "PromotionItem_productId_idx" ON "PromotionItem"("productId")`,
];

let schemaSyncPromise: Promise<void> | null = null;

/**
 * Idempotently ensures fulfillment and branch-catalog columns/tables exist.
 * Prevents production crashes when Coolify deploys new Prisma Client code
 * before manual `prisma db push` has been run.
 */
export async function ensureFulfillmentSchema(): Promise<void> {
  if (!schemaSyncPromise) {
    schemaSyncPromise = (async () => {
      for (const sql of SCHEMA_STATEMENTS) {
        await prisma.$executeRawUnsafe(sql);
      }
    })().catch((err: unknown) => {
      schemaSyncPromise = null;
      console.error("[ensureFulfillmentSchema] Failed to sync schema:", err);
      throw err;
    });
  }

  return schemaSyncPromise;
}

export const ensureCatalogBranchSchema = ensureFulfillmentSchema;
export const ensurePromotionSchema = ensureFulfillmentSchema;
export const ensureSlipSchema = ensureFulfillmentSchema;
