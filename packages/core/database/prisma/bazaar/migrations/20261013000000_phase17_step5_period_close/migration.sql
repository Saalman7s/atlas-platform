-- فاز ۱۷ گام ۵ (۱۴۰۵/۰۷/۲۲): بستن دورهٔ مالی (فصل جلالی)، تقسیم سود بین شریک/
-- سرمایه‌گذار، و اسنپ‌شات ارزش موجودی (ماهانه و پایان‌فصل).
-- spec: docs/bazaar/features/purchasing-costing-and-investors.md — بخش ۳-۴.
-- تصمیم‌ها: docs/bazaar/tasks/phase-17/PACK.md (ق۱..ق۱۳)، BRIEF.md (ت۱..ت۱۳).
--
-- 🔴 همهٔ جدول‌های این migration تازه‌اند و در هر سازمان dev خالی — هیچ دادهٔ موجودی
-- از دست نمی‌رود. تنها تغییر روی جدول موجود، CapitalMove است: ستون periodId از گام ۴
-- از قبل هست (بدون رابطه)، این‌جا فقط FK اضافه می‌شود — بدون ALTER روی نوع/نام ستون،
-- بدون نوشتن روی دادهٔ موجود.
--
-- روش: دستی (روش ۲ docs/core/DATABASE_MIGRATIONS.md) — این ماشین نه DB دارد نه
-- کانتینر، پس `prisma migrate dev` ممکن نیست. شکل از
-- `packages/core/database/prisma/bazaar/migrations/20260926000000_accounting_books_and_chart/migration.sql`
-- کپی شده (تازه‌ترین migration «جدول تازه» این پکیج، نه فقط ALTER) چون این یکی هم
-- فقط جدول/enum تازه می‌سازد؛ نسخهٔ idempotent هر دو مرجع (`DO $$ … EXCEPTION WHEN
-- duplicate_object` برای enum، `IF NOT EXISTS` برای جدول/ایندکس، و بررسی
-- pg_constraint برای FK) این‌جا هم رعایت شده تا هم با الگوی رسمی سند و هم با کارت
-- یکی باشد.

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateEnum
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE "PeriodStatus" AS ENUM ('OPEN', 'CLOSED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "LossBearing" AS ENUM ('CAPITAL_ONLY', 'SAME_AS_PROFIT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DistributionSettlement" AS ENUM ('PAID', 'RETAINED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ValuationBasis" AS ENUM ('OPENING_SEED', 'MONTH_END', 'PERIOD_END');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateTable
-- ─────────────────────────────────────────────────────────────────────────────

-- ق۱۱ · BRIEF ت۹: پیش‌فرض ۴۰٪ سرمایه، بازگشت سرمایه روی مانده‌ی نگه‌داشته هم فعال.
-- عمداً هیچ ردیفی سیده نمی‌شود — مسیر تنظیمات (کارت ۱۱) اولین بار سر ذخیره می‌سازد.
CREATE TABLE IF NOT EXISTS "ProfitShareSetting" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "capitalSharePercent" INTEGER NOT NULL DEFAULT 40,
    "lossBearing" "LossBearing" NOT NULL DEFAULT 'CAPITAL_ONLY',
    "retainedProfitEarnsCapitalReturn" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "ProfitShareSetting_pkey" PRIMARY KEY ("id")
);

-- ق۲ بند ۳: uncostedProductCount/negativeQtyProductCount — عددهایی که صفحهٔ بستن
-- کنار netProfit منتشر می‌کند، برچسب نه حدس.
CREATE TABLE IF NOT EXISTS "AccountingPeriod" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "jalaliYear" INTEGER NOT NULL,
    "quarter" INTEGER NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "status" "PeriodStatus" NOT NULL DEFAULT 'OPEN',
    "openingInventoryValue" INTEGER NOT NULL DEFAULT 0,
    "purchasesValue" INTEGER NOT NULL DEFAULT 0,
    "closingInventoryValue" INTEGER NOT NULL DEFAULT 0,
    "cogs" INTEGER NOT NULL DEFAULT 0,
    "revenue" INTEGER NOT NULL DEFAULT 0,
    "grossProfit" INTEGER NOT NULL DEFAULT 0,
    "periodExpenses" INTEGER NOT NULL DEFAULT 0,
    "netProfit" INTEGER NOT NULL DEFAULT 0,
    "uncostedProductCount" INTEGER NOT NULL DEFAULT 0,
    "negativeQtyProductCount" INTEGER NOT NULL DEFAULT 0,
    "closedAt" TIMESTAMP(3),
    "closedById" TEXT,

    CONSTRAINT "AccountingPeriod_pkey" PRIMARY KEY ("id")
);

-- ق۹: lossRecoveryAmount — چقدر از total صرف پر کردن مانده‌ی منفی سرمایهٔ ذی‌نفع شد
-- (BRIEF ت۱۰)؛ پرداختی = total − lossRecoveryAmount، مشتق، هرگز ستون نیست.
CREATE TABLE IF NOT EXISTS "ProfitDistribution" (
    "id" TEXT NOT NULL,
    "periodId" TEXT NOT NULL,
    "stakeholderId" TEXT NOT NULL,
    "weightedCapital" INTEGER NOT NULL,
    "managementAmount" INTEGER NOT NULL DEFAULT 0,
    "capitalAmount" INTEGER NOT NULL DEFAULT 0,
    "total" INTEGER NOT NULL,
    "lossRecoveryAmount" INTEGER NOT NULL DEFAULT 0,
    "settlement" "DistributionSettlement" NOT NULL DEFAULT 'RETAINED',

    CONSTRAINT "ProfitDistribution_pkey" PRIMARY KEY ("id")
);

-- ق۲ بند ۴: دو مدلی که سند هیچ‌کجا اسم نمی‌برد — ارزش موجودی به‌ازای هر سازمان در هر
-- لحظهٔ OPENING_SEED/MONTH_END/PERIOD_END.
CREATE TABLE IF NOT EXISTS "InventoryValuationSnapshot" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "asOf" TIMESTAMP(3) NOT NULL,
    "basis" "ValuationBasis" NOT NULL,
    "totalValue" INTEGER NOT NULL,
    "uncostedProductCount" INTEGER NOT NULL DEFAULT 0,
    "negativeQtyProductCount" INTEGER NOT NULL DEFAULT 0,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InventoryValuationSnapshot_pkey" PRIMARY KEY ("id")
);

-- unitCost عمداً nullable: null یعنی «بهای شناخته‌شده‌ای نیست» (کالای فقط-ADJUSTMENT)،
-- با صفر یکی نیست (ق۲ بند ۳).
CREATE TABLE IF NOT EXISTS "InventoryValuationLine" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "qty" INTEGER NOT NULL,
    "unitCost" INTEGER,
    "value" INTEGER NOT NULL,

    CONSTRAINT "InventoryValuationLine_pkey" PRIMARY KEY ("id")
);

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateIndex
-- ─────────────────────────────────────────────────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS "ProfitShareSetting_organizationId_key" ON "ProfitShareSetting"("organizationId");

CREATE UNIQUE INDEX IF NOT EXISTS "AccountingPeriod_organizationId_jalaliYear_quarter_key" ON "AccountingPeriod"("organizationId", "jalaliYear", "quarter");
CREATE INDEX IF NOT EXISTS "AccountingPeriod_organizationId_status_idx" ON "AccountingPeriod"("organizationId", "status");

CREATE UNIQUE INDEX IF NOT EXISTS "ProfitDistribution_periodId_stakeholderId_key" ON "ProfitDistribution"("periodId", "stakeholderId");
CREATE INDEX IF NOT EXISTS "ProfitDistribution_stakeholderId_idx" ON "ProfitDistribution"("stakeholderId");

CREATE UNIQUE INDEX IF NOT EXISTS "InventoryValuationSnapshot_organizationId_asOf_basis_key" ON "InventoryValuationSnapshot"("organizationId", "asOf", "basis");

CREATE UNIQUE INDEX IF NOT EXISTS "InventoryValuationLine_snapshotId_productId_key" ON "InventoryValuationLine"("snapshotId", "productId");
CREATE INDEX IF NOT EXISTS "InventoryValuationLine_snapshotId_idx" ON "InventoryValuationLine"("snapshotId");
CREATE INDEX IF NOT EXISTS "InventoryValuationLine_productId_idx" ON "InventoryValuationLine"("productId");

CREATE INDEX IF NOT EXISTS "CapitalMove_periodId_idx" ON "CapitalMove"("periodId");

-- ─────────────────────────────────────────────────────────────────────────────
-- AddForeignKey
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProfitShareSetting_organizationId_fkey') THEN
    ALTER TABLE "ProfitShareSetting" ADD CONSTRAINT "ProfitShareSetting_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AccountingPeriod_organizationId_fkey') THEN
    ALTER TABLE "AccountingPeriod" ADD CONSTRAINT "AccountingPeriod_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AccountingPeriod_closedById_fkey') THEN
    ALTER TABLE "AccountingPeriod" ADD CONSTRAINT "AccountingPeriod_closedById_fkey" FOREIGN KEY ("closedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProfitDistribution_periodId_fkey') THEN
    ALTER TABLE "ProfitDistribution" ADD CONSTRAINT "ProfitDistribution_periodId_fkey" FOREIGN KEY ("periodId") REFERENCES "AccountingPeriod"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProfitDistribution_stakeholderId_fkey') THEN
    ALTER TABLE "ProfitDistribution" ADD CONSTRAINT "ProfitDistribution_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "Stakeholder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InventoryValuationSnapshot_organizationId_fkey') THEN
    ALTER TABLE "InventoryValuationSnapshot" ADD CONSTRAINT "InventoryValuationSnapshot_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InventoryValuationSnapshot_createdById_fkey') THEN
    ALTER TABLE "InventoryValuationSnapshot" ADD CONSTRAINT "InventoryValuationSnapshot_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InventoryValuationLine_snapshotId_fkey') THEN
    ALTER TABLE "InventoryValuationLine" ADD CONSTRAINT "InventoryValuationLine_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "InventoryValuationSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InventoryValuationLine_productId_fkey') THEN
    ALTER TABLE "InventoryValuationLine" ADD CONSTRAINT "InventoryValuationLine_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

-- فاز ۱۷ گام ۵ روی ستون موجود CapitalMove.periodId — فقط رابطه، بدون دست‌زدن به داده
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CapitalMove_periodId_fkey') THEN
    ALTER TABLE "CapitalMove" ADD CONSTRAINT "CapitalMove_periodId_fkey" FOREIGN KEY ("periodId") REFERENCES "AccountingPeriod"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- CHECK constraints — Prisma نمی‌تواند این‌ها را بیان کند
-- ─────────────────────────────────────────────────────────────────────────────
-- Σ-درصد (managementSharePercent شرکای فعال + capitalSharePercent = ۱۰۰) بین چند
-- ردیف جدول Stakeholder پخش است و با CHECK تک‌جدولی بیان نمی‌شود — اعتبارسنج کارت ۰۳.
DO $$ BEGIN
  ALTER TABLE "AccountingPeriod" ADD CONSTRAINT "AccountingPeriod_quarter_range_check"
    CHECK ("quarter" BETWEEN 1 AND 4);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "ProfitShareSetting" ADD CONSTRAINT "ProfitShareSetting_capitalSharePercent_range_check"
    CHECK ("capitalSharePercent" BETWEEN 0 AND 100);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "InventoryValuationLine" ADD CONSTRAINT "InventoryValuationLine_unitCost_nonnegative_check"
    CHECK ("unitCost" IS NULL OR "unitCost" >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
