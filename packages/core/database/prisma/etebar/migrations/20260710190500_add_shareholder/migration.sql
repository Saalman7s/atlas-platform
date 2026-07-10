-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "SharePurchaseStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'CANCELLED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "Share" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "personnelId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Share_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "SharePurchase" (
    "id" TEXT NOT NULL,
    "shareId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL(15,0) NOT NULL,
    "totalAmount" DECIMAL(15,0) NOT NULL,
    "status" "SharePurchaseStatus" NOT NULL DEFAULT 'PENDING',
    "paymentMethod" TEXT NOT NULL DEFAULT 'ZIBAL',
    "trackId" TEXT,
    "refNumber" TEXT,
    "createdById" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SharePurchase_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Share_personnelId_key" ON "Share"("personnelId");
CREATE INDEX IF NOT EXISTS "Share_organizationId_idx" ON "Share"("organizationId");
CREATE UNIQUE INDEX IF NOT EXISTS "SharePurchase_trackId_key" ON "SharePurchase"("trackId");
CREATE INDEX IF NOT EXISTS "SharePurchase_status_idx" ON "SharePurchase"("status");
CREATE INDEX IF NOT EXISTS "SharePurchase_trackId_idx" ON "SharePurchase"("trackId");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SharePurchase_shareId_fkey') THEN
        ALTER TABLE "SharePurchase" ADD CONSTRAINT "SharePurchase_shareId_fkey"
        FOREIGN KEY ("shareId") REFERENCES "Share"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;
