-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "RevenueSource" AS ENUM ('SERVICE_FEE', 'SUPPLIER_COMMISSION', 'OTHER');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "Revenue" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "installmentId" TEXT,
    "source" "RevenueSource" NOT NULL,
    "amount" DECIMAL(15,0) NOT NULL,
    "description" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Revenue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Revenue_organizationId_idx" ON "Revenue"("organizationId");
CREATE INDEX IF NOT EXISTS "Revenue_installmentId_idx" ON "Revenue"("installmentId");
CREATE INDEX IF NOT EXISTS "Revenue_source_idx" ON "Revenue"("source");
CREATE INDEX IF NOT EXISTS "Revenue_recordedAt_idx" ON "Revenue"("recordedAt");

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Revenue_organizationId_fkey') THEN
        ALTER TABLE "Revenue" ADD CONSTRAINT "Revenue_organizationId_fkey" 
        FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") 
        ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Revenue_installmentId_fkey') THEN
        ALTER TABLE "Revenue" ADD CONSTRAINT "Revenue_installmentId_fkey" 
        FOREIGN KEY ("installmentId") REFERENCES "Installment"("id") 
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
