-- AlterTable
ALTER TABLE "Installment" ADD COLUMN IF NOT EXISTS "lateEntry" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE IF NOT EXISTS "BillingPeriodClosure" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "periodKey" TEXT NOT NULL,
    "closedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedById" TEXT NOT NULL,
    "needsResync" BOOLEAN NOT NULL DEFAULT false,
    "resyncedAt" TIMESTAMP(3),

    CONSTRAINT "BillingPeriodClosure_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "BillingPeriodClosure_organizationId_periodKey_key" ON "BillingPeriodClosure"("organizationId", "periodKey");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BillingPeriodClosure_organizationId_idx" ON "BillingPeriodClosure"("organizationId");
