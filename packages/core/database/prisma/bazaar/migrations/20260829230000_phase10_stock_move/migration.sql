-- فاز ۱۰ (docs/bazaar/features/inventory.md بند ۲): دفتر حرکت انبار.
-- Product.stockQty بعد از این می‌شود کش بازساختنی از مجموع StockMove.qty؛ خودش دست‌نخورده می‌ماند.

-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "StockMoveType" AS ENUM ('PURCHASE', 'SALE', 'RETURN', 'ADJUSTMENT', 'UNPACK');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "StockMove" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "type" "StockMoveType" NOT NULL,
    "qty" INTEGER NOT NULL,
    "unitCost" INTEGER,
    "invoiceId" TEXT,
    "salesReturnId" TEXT,
    "importBatchId" TEXT,
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StockMove_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StockMove_organizationId_productId_createdAt_idx" ON "StockMove"("organizationId", "productId", "createdAt");
CREATE INDEX IF NOT EXISTS "StockMove_invoiceId_idx" ON "StockMove"("invoiceId");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StockMove_productId_fkey') THEN
        ALTER TABLE "StockMove" ADD CONSTRAINT "StockMove_productId_fkey"
        FOREIGN KEY ("productId") REFERENCES "Product"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;
