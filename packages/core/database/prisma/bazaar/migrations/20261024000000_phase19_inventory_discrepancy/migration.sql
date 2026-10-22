-- فاز ۱۹ (۱۴۰۵/۰۸/۰۱): دفتر مغایرت انبار و اشانتیون تأمین‌کننده.
-- spec: docs/bazaar/features/inventory-discrepancy.md — بخش ۲-۱ (مدل داده)، بخش ۵
-- (پاسخ‌های ۰۴). تصمیم‌ها: docs/bazaar/tasks/phase-19/PACK.md (ق۱..ق۱۲).
--
-- 🔴 این migration هیچ ردیفی seed نمی‌کند — دستهٔ هزینهٔ «ضایعات» را کارت ۰۸ در اولین
-- اجرا می‌سازد، دقیقاً مثل ExpenseCategory استهلاک در فاز ۲۱ کارت ۰۵.
--
-- روش: دستی (روش ۲ docs/core/DATABASE_MIGRATIONS.md). شکلِ idempotent از
-- migrations/20261019000000_phase21_fixed_assets/migration.sql کپی شده: `DO $$ …
-- EXCEPTION WHEN duplicate_object` برای enum/CHECK، `IF NOT EXISTS` برای
-- جدول/ایندکس/ستون، بررسی pg_constraint برای FK.

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateEnum
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE "DiscrepancySource" AS ENUM ('PRODUCTION_SHORTAGE', 'STOCK_COUNT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DiscrepancyStatus" AS ENUM ('OPEN', 'RESOLVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DiscrepancyResolutionKind" AS ENUM (
    'PURCHASE_INVOICE_ERROR', 'RECIPE_INACCURATE', 'SUPPLIER_FREEBIE', 'WASTAGE', 'UNRECORDED_PURCHASE'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateTable
-- ─────────────────────────────────────────────────────────────────────────────

-- دفتر مغایرت. ق۱: مستقل از ProductionInput — آن مدل با ویرایش سند DRAFT Cascade
-- حذف می‌شود، پس یک حکم بررسی روی آن ستون با ویرایش بعدی بی‌صدا پاک می‌شد.
CREATE TABLE IF NOT EXISTS "InventoryDiscrepancy" (
    "id"                   TEXT NOT NULL,
    "organizationId"       TEXT NOT NULL,
    "productId"            TEXT NOT NULL,
    "source"               "DiscrepancySource" NOT NULL,
    "productionInputId"    TEXT,
    "qty"                  INTEGER NOT NULL,
    "systemQtyAtDiscovery" INTEGER,
    "status"               "DiscrepancyStatus" NOT NULL DEFAULT 'OPEN',
    "resolutionKind"       "DiscrepancyResolutionKind",
    "resolutionNote"       TEXT,
    "resolvedById"         TEXT,
    "resolvedAt"           TIMESTAMP(3),
    "stockMoveId"          TEXT,
    "expenseDocId"         TEXT,
    "purchaseInvoiceId"    TEXT,
    "createdById"          TEXT NOT NULL,
    "createdAt"            TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InventoryDiscrepancy_pkey" PRIMARY KEY ("id")
);

-- ─────────────────────────────────────────────────────────────────────────────
-- AlterTable — ستون‌های تازه روی مدل‌های موجود
-- ─────────────────────────────────────────────────────────────────────────────

-- ارجاع ممیزی کاردکس به ردیف دفتر مغایرتی که این حرکت را ساخته (عمداً بدون FK پایین
-- را ببینید — همان الگوی ستون‌های دیگر این جدول).
ALTER TABLE "StockMove" ADD COLUMN IF NOT EXISTS "inventoryDiscrepancyId" TEXT;

-- پ۱۱: تفکیک نمایشی periodExpenses، نه کسر اضافه (🔴 کامنت کامل در schema.prisma).
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "wastageExpense" INTEGER NOT NULL DEFAULT 0;

-- ق۱۰: unitPrice/netAmount صریحاً ۰ یک بهای شناخته‌شده است، نه معادل unitCost=null.
ALTER TABLE "PurchaseInvoiceItem" ADD COLUMN IF NOT EXISTS "isFreebie" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "InvoiceItem" ADD COLUMN IF NOT EXISTS "isFreebie" BOOLEAN NOT NULL DEFAULT false;

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateIndex
-- ─────────────────────────────────────────────────────────────────────────────

-- یک ردیف دفتر به‌ازای هر ورودی تولید — ایدمپوتنسیِ تأیید دوبارهٔ همان سند (کارت ۰۲).
-- NULL چندتایی مجاز است (Postgres)، یعنی کمبود شمارش انبار این یکتایی را نمی‌بیند.
CREATE UNIQUE INDEX IF NOT EXISTS "InventoryDiscrepancy_productionInputId_key" ON "InventoryDiscrepancy"("productionInputId");

-- فهرست دفتر و شمارندهٔ داشبورد.
CREATE INDEX IF NOT EXISTS "InventoryDiscrepancy_organizationId_status_idx" ON "InventoryDiscrepancy"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "InventoryDiscrepancy_organizationId_productId_idx" ON "InventoryDiscrepancy"("organizationId", "productId");
CREATE INDEX IF NOT EXISTS "InventoryDiscrepancy_productionInputId_idx" ON "InventoryDiscrepancy"("productionInputId");

-- ─────────────────────────────────────────────────────────────────────────────
-- AddForeignKey
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InventoryDiscrepancy_organizationId_fkey') THEN
    ALTER TABLE "InventoryDiscrepancy" ADD CONSTRAINT "InventoryDiscrepancy_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InventoryDiscrepancy_productId_fkey') THEN
    ALTER TABLE "InventoryDiscrepancy" ADD CONSTRAINT "InventoryDiscrepancy_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InventoryDiscrepancy_resolvedById_fkey') THEN
    ALTER TABLE "InventoryDiscrepancy" ADD CONSTRAINT "InventoryDiscrepancy_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InventoryDiscrepancy_createdById_fkey') THEN
    ALTER TABLE "InventoryDiscrepancy" ADD CONSTRAINT "InventoryDiscrepancy_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- CHECK constraints — Prisma نمی‌تواند این‌ها را بیان کند
-- ─────────────────────────────────────────────────────────────────────────────

-- یک مغایرت صفر مغایرت نیست.
DO $$ BEGIN
  ALTER TABLE "InventoryDiscrepancy" ADD CONSTRAINT "InventoryDiscrepancy_qty_nonzero_check"
    CHECK ("qty" <> 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- یک ردیف RESOLVED بی‌علت/بی‌بررسی‌کننده ممیزی‌ناپذیر است.
DO $$ BEGIN
  ALTER TABLE "InventoryDiscrepancy" ADD CONSTRAINT "InventoryDiscrepancy_resolved_fields_check"
    CHECK (
      "status" <> 'RESOLVED'
      OR ("resolutionKind" IS NOT NULL AND "resolvedAt" IS NOT NULL AND "resolvedById" IS NOT NULL)
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- یک ردیف OPEN نباید نتیجهٔ بررسی‌ای از قبل داشته باشد (پ۷/پ۸ — بدون وضعیت میانی).
DO $$ BEGIN
  ALTER TABLE "InventoryDiscrepancy" ADD CONSTRAINT "InventoryDiscrepancy_open_no_resolution_check"
    CHECK ("status" <> 'OPEN' OR "resolutionKind" IS NULL);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- منبع «کمبود تولید» بی‌لینک به سند تولید معنا ندارد.
DO $$ BEGIN
  ALTER TABLE "InventoryDiscrepancy" ADD CONSTRAINT "InventoryDiscrepancy_production_source_has_input_check"
    CHECK ("source" <> 'PRODUCTION_SHORTAGE' OR "productionInputId" IS NOT NULL);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AccountingPeriod" ADD CONSTRAINT "AccountingPeriod_wastageExpense_nonnegative_check"
    CHECK ("wastageExpense" >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
