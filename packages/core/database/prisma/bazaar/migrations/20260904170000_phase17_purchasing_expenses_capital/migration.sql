-- فاز ۱۷ گام‌های ۱، ۲ و ۴ — فاکتور خرید، پرداخت خروجی، هزینه و سرشکن، دفتر سرمایه.
-- سند طراحی: docs/bazaar/features/purchasing-costing-and-investors.md
--
-- ⚠️ این migration دستی و با timestamp دست‌ساز نام‌گذاری شده (الگوی جاری این مخزن) و
-- ممکن است با migration نشست موازیِ فاز ۱۳ نیاز به هماهنگی ترتیب داشته باشد. چون هیچ
-- شیء مشترکی را تغییر نمی‌دهد (فقط جدول/enum جدید + یک ستون nullable روی StockMove)،
-- هر ترتیبی از دو migration بی‌ضرر است.
--
-- الگوی idempotent طبق docs/core/DATABASE_MIGRATIONS.md.

-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "PurchaseInvoiceStatus" AS ENUM ('DRAFT', 'CONFIRMED', 'CANCELLED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "PurchasePaymentTerm" AS ENUM ('CASH', 'CREDIT');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "ExpenseKind" AS ENUM ('PRODUCT_COST', 'PERIOD_COST');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "StakeholderKind" AS ENUM ('PARTNER', 'INVESTOR');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "CapitalMoveKind" AS ENUM ('CONTRIBUTION', 'WITHDRAWAL', 'CREDIT_OPEN', 'CREDIT_CLOSE', 'PROFIT_RETAINED', 'PROFIT_PAID', 'LOSS_ABSORBED', 'ADJUSTMENT');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- AlterTable
ALTER TABLE "StockMove" ADD COLUMN IF NOT EXISTS "purchaseInvoiceId" TEXT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "PurchaseInvoice" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "supplierNumber" TEXT,
    "invoiceDate" TIMESTAMP(3) NOT NULL,
    "paymentTerm" "PurchasePaymentTerm" NOT NULL DEFAULT 'CASH',
    "dueDate" TIMESTAMP(3),
    "subtotal" INTEGER NOT NULL,
    "discount" INTEGER NOT NULL DEFAULT 0,
    "total" INTEGER NOT NULL,
    "status" "PurchaseInvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "importBatchId" TEXT,
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedAt" TIMESTAMP(3),

    CONSTRAINT "PurchaseInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "PurchaseInvoiceItem" (
    "id" TEXT NOT NULL,
    "purchaseInvoiceId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "qty" INTEGER NOT NULL,
    "unitPrice" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "discountAmount" INTEGER NOT NULL DEFAULT 0,
    "netAmount" INTEGER NOT NULL,
    "allocatedExpense" INTEGER NOT NULL DEFAULT 0,
    "landedUnitCost" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PurchaseInvoiceItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "PaymentOut" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "purchaseInvoiceId" TEXT,
    "expenseDocId" TEXT,
    "amount" INTEGER NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL,
    "paidByStakeholderId" TEXT,
    "ref" TEXT,
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentOut_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ExpenseCategory" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "ExpenseKind" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "ExpenseCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ExpenseDoc" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "expenseCategoryId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "supplierId" TEXT,
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExpenseDoc_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ExpenseAllocation" (
    "id" TEXT NOT NULL,
    "expenseDocId" TEXT NOT NULL,
    "purchaseInvoiceItemId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,

    CONSTRAINT "ExpenseAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Stakeholder" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "StakeholderKind" NOT NULL,
    "managementSharePercent" INTEGER NOT NULL DEFAULT 0,
    "title" TEXT,
    "userId" TEXT,
    "phone" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Stakeholder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "CapitalMove" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "stakeholderId" TEXT NOT NULL,
    "kind" "CapitalMoveKind" NOT NULL,
    "amount" INTEGER NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "purchaseInvoiceId" TEXT,
    "paymentOutId" TEXT,
    "periodId" TEXT,
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CapitalMove_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PurchaseInvoice_organizationId_invoiceDate_idx" ON "PurchaseInvoice"("organizationId", "invoiceDate");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PurchaseInvoice_supplierId_idx" ON "PurchaseInvoice"("supplierId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "PurchaseInvoice_organizationId_number_key" ON "PurchaseInvoice"("organizationId", "number");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PurchaseInvoiceItem_purchaseInvoiceId_idx" ON "PurchaseInvoiceItem"("purchaseInvoiceId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PurchaseInvoiceItem_productId_idx" ON "PurchaseInvoiceItem"("productId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PaymentOut_organizationId_paidAt_idx" ON "PaymentOut"("organizationId", "paidAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PaymentOut_purchaseInvoiceId_idx" ON "PaymentOut"("purchaseInvoiceId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PaymentOut_expenseDocId_idx" ON "PaymentOut"("expenseDocId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ExpenseCategory_organizationId_idx" ON "ExpenseCategory"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "ExpenseCategory_organizationId_name_key" ON "ExpenseCategory"("organizationId", "name");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ExpenseDoc_organizationId_occurredAt_idx" ON "ExpenseDoc"("organizationId", "occurredAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ExpenseAllocation_purchaseInvoiceItemId_idx" ON "ExpenseAllocation"("purchaseInvoiceItemId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "ExpenseAllocation_expenseDocId_purchaseInvoiceItemId_key" ON "ExpenseAllocation"("expenseDocId", "purchaseInvoiceItemId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Stakeholder_organizationId_idx" ON "Stakeholder"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Stakeholder_organizationId_name_key" ON "Stakeholder"("organizationId", "name");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "CapitalMove_organizationId_stakeholderId_occurredAt_idx" ON "CapitalMove"("organizationId", "stakeholderId", "occurredAt");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PurchaseInvoice_organizationId_fkey') THEN
        ALTER TABLE "PurchaseInvoice" ADD CONSTRAINT "PurchaseInvoice_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PurchaseInvoice_supplierId_fkey') THEN
        ALTER TABLE "PurchaseInvoice" ADD CONSTRAINT "PurchaseInvoice_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PurchaseInvoice_createdById_fkey') THEN
        ALTER TABLE "PurchaseInvoice" ADD CONSTRAINT "PurchaseInvoice_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PurchaseInvoiceItem_purchaseInvoiceId_fkey') THEN
        ALTER TABLE "PurchaseInvoiceItem" ADD CONSTRAINT "PurchaseInvoiceItem_purchaseInvoiceId_fkey" FOREIGN KEY ("purchaseInvoiceId") REFERENCES "PurchaseInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PurchaseInvoiceItem_productId_fkey') THEN
        ALTER TABLE "PurchaseInvoiceItem" ADD CONSTRAINT "PurchaseInvoiceItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PaymentOut_organizationId_fkey') THEN
        ALTER TABLE "PaymentOut" ADD CONSTRAINT "PaymentOut_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PaymentOut_purchaseInvoiceId_fkey') THEN
        ALTER TABLE "PaymentOut" ADD CONSTRAINT "PaymentOut_purchaseInvoiceId_fkey" FOREIGN KEY ("purchaseInvoiceId") REFERENCES "PurchaseInvoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PaymentOut_expenseDocId_fkey') THEN
        ALTER TABLE "PaymentOut" ADD CONSTRAINT "PaymentOut_expenseDocId_fkey" FOREIGN KEY ("expenseDocId") REFERENCES "ExpenseDoc"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PaymentOut_paidByStakeholderId_fkey') THEN
        ALTER TABLE "PaymentOut" ADD CONSTRAINT "PaymentOut_paidByStakeholderId_fkey" FOREIGN KEY ("paidByStakeholderId") REFERENCES "Stakeholder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PaymentOut_createdById_fkey') THEN
        ALTER TABLE "PaymentOut" ADD CONSTRAINT "PaymentOut_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ExpenseCategory_organizationId_fkey') THEN
        ALTER TABLE "ExpenseCategory" ADD CONSTRAINT "ExpenseCategory_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ExpenseDoc_organizationId_fkey') THEN
        ALTER TABLE "ExpenseDoc" ADD CONSTRAINT "ExpenseDoc_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ExpenseDoc_expenseCategoryId_fkey') THEN
        ALTER TABLE "ExpenseDoc" ADD CONSTRAINT "ExpenseDoc_expenseCategoryId_fkey" FOREIGN KEY ("expenseCategoryId") REFERENCES "ExpenseCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ExpenseDoc_supplierId_fkey') THEN
        ALTER TABLE "ExpenseDoc" ADD CONSTRAINT "ExpenseDoc_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ExpenseDoc_createdById_fkey') THEN
        ALTER TABLE "ExpenseDoc" ADD CONSTRAINT "ExpenseDoc_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ExpenseAllocation_expenseDocId_fkey') THEN
        ALTER TABLE "ExpenseAllocation" ADD CONSTRAINT "ExpenseAllocation_expenseDocId_fkey" FOREIGN KEY ("expenseDocId") REFERENCES "ExpenseDoc"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ExpenseAllocation_purchaseInvoiceItemId_fkey') THEN
        ALTER TABLE "ExpenseAllocation" ADD CONSTRAINT "ExpenseAllocation_purchaseInvoiceItemId_fkey" FOREIGN KEY ("purchaseInvoiceItemId") REFERENCES "PurchaseInvoiceItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Stakeholder_organizationId_fkey') THEN
        ALTER TABLE "Stakeholder" ADD CONSTRAINT "Stakeholder_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Stakeholder_userId_fkey') THEN
        ALTER TABLE "Stakeholder" ADD CONSTRAINT "Stakeholder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CapitalMove_organizationId_fkey') THEN
        ALTER TABLE "CapitalMove" ADD CONSTRAINT "CapitalMove_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CapitalMove_stakeholderId_fkey') THEN
        ALTER TABLE "CapitalMove" ADD CONSTRAINT "CapitalMove_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "Stakeholder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CapitalMove_purchaseInvoiceId_fkey') THEN
        ALTER TABLE "CapitalMove" ADD CONSTRAINT "CapitalMove_purchaseInvoiceId_fkey" FOREIGN KEY ("purchaseInvoiceId") REFERENCES "PurchaseInvoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CapitalMove_paymentOutId_fkey') THEN
        ALTER TABLE "CapitalMove" ADD CONSTRAINT "CapitalMove_paymentOutId_fkey" FOREIGN KEY ("paymentOutId") REFERENCES "PaymentOut"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CapitalMove_createdById_fkey') THEN
        ALTER TABLE "CapitalMove" ADD CONSTRAINT "CapitalMove_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

