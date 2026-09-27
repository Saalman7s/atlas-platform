-- CreateEnum
CREATE TYPE "JournalEntryStatus" AS ENUM ('DRAFT', 'REVIEWED', 'APPROVED', 'FINALIZED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AccountNature" ADD VALUE 'NONE';
ALTER TYPE "AccountNature" ADD VALUE 'STRICT_DEBIT';
ALTER TYPE "AccountNature" ADD VALUE 'STRICT_CREDIT';

-- AlterTable
ALTER TABLE "Account" ALTER COLUMN "nature" SET DEFAULT 'NONE';

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "showCostCenterAsSubsidiary" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "CostCenter" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parentId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CostCenter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalEntry" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "bookSetId" TEXT NOT NULL,
    "fiscalYearId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "referenceNumber" TEXT,
    "entryDate" TIMESTAMP(3) NOT NULL,
    "description" TEXT NOT NULL,
    "status" "JournalEntryStatus" NOT NULL DEFAULT 'DRAFT',
    "totalDebit" BIGINT NOT NULL DEFAULT 0,
    "totalCredit" BIGINT NOT NULL DEFAULT 0,
    "sourceModule" TEXT NOT NULL DEFAULT 'MANUAL',
    "sourceRefId" TEXT,
    "postingRuleKey" TEXT,
    "reversalOfId" TEXT,
    "createdById" TEXT NOT NULL,
    "finalizedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JournalEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalLine" (
    "id" TEXT NOT NULL,
    "journalEntryId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "bookSetId" TEXT NOT NULL,
    "lineNumber" INTEGER NOT NULL,
    "accountId" TEXT NOT NULL,
    "costCenterId" TEXT,
    "debit" BIGINT NOT NULL DEFAULT 0,
    "credit" BIGINT NOT NULL DEFAULT 0,
    "description" TEXT,
    "currencyCode" TEXT,
    "exchangeRate" DECIMAL(20,6),
    "foreignAmount" DECIMAL(20,4),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JournalLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalLineSubsidiary" (
    "id" TEXT NOT NULL,
    "journalLineId" TEXT NOT NULL,
    "subsidiaryTypeId" TEXT NOT NULL,
    "subsidiaryAccountId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JournalLineSubsidiary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CostCenter_organizationId_idx" ON "CostCenter"("organizationId");

-- CreateIndex
CREATE INDEX "CostCenter_parentId_idx" ON "CostCenter"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "CostCenter_organizationId_code_key" ON "CostCenter"("organizationId", "code");

-- CreateIndex
CREATE INDEX "JournalEntry_organizationId_bookSetId_idx" ON "JournalEntry"("organizationId", "bookSetId");

-- CreateIndex
CREATE INDEX "JournalEntry_fiscalYearId_idx" ON "JournalEntry"("fiscalYearId");

-- CreateIndex
CREATE INDEX "JournalEntry_organizationId_bookSetId_entryDate_idx" ON "JournalEntry"("organizationId", "bookSetId", "entryDate");

-- CreateIndex
CREATE INDEX "JournalEntry_status_idx" ON "JournalEntry"("status");

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_bookSetId_fiscalYearId_number_key" ON "JournalEntry"("bookSetId", "fiscalYearId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_bookSetId_fiscalYearId_referenceNumber_key" ON "JournalEntry"("bookSetId", "fiscalYearId", "referenceNumber");

-- CreateIndex
CREATE INDEX "JournalLine_organizationId_bookSetId_accountId_idx" ON "JournalLine"("organizationId", "bookSetId", "accountId");

-- CreateIndex
CREATE INDEX "JournalLine_costCenterId_idx" ON "JournalLine"("costCenterId");

-- CreateIndex
CREATE INDEX "JournalLine_journalEntryId_idx" ON "JournalLine"("journalEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "JournalLine_journalEntryId_lineNumber_key" ON "JournalLine"("journalEntryId", "lineNumber");

-- CreateIndex
CREATE INDEX "JournalLineSubsidiary_subsidiaryAccountId_idx" ON "JournalLineSubsidiary"("subsidiaryAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "JournalLineSubsidiary_journalLineId_subsidiaryTypeId_key" ON "JournalLineSubsidiary"("journalLineId", "subsidiaryTypeId");

-- AddForeignKey
ALTER TABLE "CostCenter" ADD CONSTRAINT "CostCenter_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostCenter" ADD CONSTRAINT "CostCenter_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "CostCenter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_bookSetId_fkey" FOREIGN KEY ("bookSetId") REFERENCES "BookSet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_fiscalYearId_fkey" FOREIGN KEY ("fiscalYearId") REFERENCES "FiscalYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_reversalOfId_fkey" FOREIGN KEY ("reversalOfId") REFERENCES "JournalEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "JournalEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_costCenterId_fkey" FOREIGN KEY ("costCenterId") REFERENCES "CostCenter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLineSubsidiary" ADD CONSTRAINT "JournalLineSubsidiary_journalLineId_fkey" FOREIGN KEY ("journalLineId") REFERENCES "JournalLine"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLineSubsidiary" ADD CONSTRAINT "JournalLineSubsidiary_subsidiaryTypeId_fkey" FOREIGN KEY ("subsidiaryTypeId") REFERENCES "SubsidiaryType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLineSubsidiary" ADD CONSTRAINT "JournalLineSubsidiary_subsidiaryAccountId_fkey" FOREIGN KEY ("subsidiaryAccountId") REFERENCES "SubsidiaryAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ت۱۹ (فاز ۲۴ گام ۲): تعادل سند دو لایه دارد — سرویس داخل تراکنش جمع را بازمحاسبه و
-- مقایسه می‌کند (۴۲۲ در ناموازنی)، و این CHECK دیتابیس همان تضمین را در سطح ستون‌های
-- جمع (totalDebit/totalCredit) نگه می‌دارد. Prisma این را بیان نمی‌کند، دستی است.
ALTER TABLE "JournalEntry"
  ADD CONSTRAINT "JournalEntry_balanced_check" CHECK ("totalDebit" = "totalCredit");

-- هر ردیف سند فقط یک طرف دارد — یا بدهکار یا بستانکار، هرگز هر دو و هرگز منفی.
ALTER TABLE "JournalLine"
  ADD CONSTRAINT "JournalLine_one_side_check"
  CHECK ("debit" >= 0 AND "credit" >= 0 AND ("debit" = 0 OR "credit" = 0));
