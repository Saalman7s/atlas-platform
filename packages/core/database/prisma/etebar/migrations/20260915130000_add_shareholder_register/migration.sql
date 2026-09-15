-- دفتر سهامداران، شماره‌گذاری، تأیید مدیر و خروجی اتاق تعاون (SHAREHOLDER_REGISTER.md فاز R1)

-- AlterEnum: BATCH برای IdentityCheckContext (استعلام دسته‌ای)
ALTER TYPE "IdentityCheckContext" ADD VALUE IF NOT EXISTS 'BATCH';

-- AlterEnum: وضعیت‌های جدید SharePurchaseStatus
ALTER TYPE "SharePurchaseStatus" ADD VALUE IF NOT EXISTS 'AWAITING_APPROVAL';
ALTER TYPE "SharePurchaseStatus" ADD VALUE IF NOT EXISTS 'REJECTED';
ALTER TYPE "SharePurchaseStatus" ADD VALUE IF NOT EXISTS 'REFUNDED';

-- AlterTable: Share — شمارهٔ عضویت، تعداد اولیه، محل خدمت، تأیید مدیر
ALTER TABLE "Share" ADD COLUMN IF NOT EXISTS "membershipNumber" INTEGER;
ALTER TABLE "Share" ADD COLUMN IF NOT EXISTS "initialQuantity" DECIMAL(8, 2);
ALTER TABLE "Share" ADD COLUMN IF NOT EXISTS "workPlace" TEXT;
ALTER TABLE "Share" ADD COLUMN IF NOT EXISTS "approvedAt" TIMESTAMP(3);
ALTER TABLE "Share" ADD COLUMN IF NOT EXISTS "approvedById" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Share_organizationId_membershipNumber_key" ON "Share"("organizationId", "membershipNumber");

-- AlterTable: SharePurchase — بررسی مدیر و بازگشت وجه
ALTER TABLE "SharePurchase" ADD COLUMN IF NOT EXISTS "reviewedById" TEXT;
ALTER TABLE "SharePurchase" ADD COLUMN IF NOT EXISTS "reviewedAt" TIMESTAMP(3);
ALTER TABLE "SharePurchase" ADD COLUMN IF NOT EXISTS "rejectReason" TEXT;
ALTER TABLE "SharePurchase" ADD COLUMN IF NOT EXISTS "refundReference" TEXT;
ALTER TABLE "SharePurchase" ADD COLUMN IF NOT EXISTS "refundedAt" TIMESTAMP(3);

-- AlterTable: Personnel — محل صدور (جایگزین محل تولد در فرم عضویت) و محل خدمت
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "idIssuePlace" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "workPlace" TEXT;

-- CreateTable: IdentityBatch (استعلام دسته‌ای مدیر)
CREATE TABLE IF NOT EXISTS "IdentityBatch" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "total" INTEGER NOT NULL,
    "processed" INTEGER NOT NULL DEFAULT 0,
    "verified" INTEGER NOT NULL DEFAULT 0,
    "failed" INTEGER NOT NULL DEFAULT 0,
    "providerCalls" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "IdentityBatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "IdentityBatch_organizationId_createdAt_idx" ON "IdentityBatch"("organizationId", "createdAt");
