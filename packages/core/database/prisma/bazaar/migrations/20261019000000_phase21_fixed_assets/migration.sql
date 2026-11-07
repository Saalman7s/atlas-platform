-- فاز ۲۱ (۱۴۰۵/۰۷/۲۷): دفتر دارایی ثابت، استهلاک ماهانه و واگذاری.
-- spec: docs/bazaar/features/fixed-assets.md — بخش ۳ (مدل داده).
-- تصمیم‌ها: docs/bazaar/tasks/phase-21/PACK.md (ق۱..ق۹).
--
-- 🔴 این migration هیچ PostingRule/JournalEntry نمی‌سازد (ق۶) و هیچ ردیفی seed
-- نمی‌کند (نه AssetGroup، نه جدول مادهٔ ۱۴۹، نه ExpenseCategory «استهلاک دارایی
-- ثابت» — کارت ۰۵ آن را در اولین اجرا می‌سازد؛ دقیقاً مثل ProfitShareSetting که
-- کارت ۰۱ فاز ۱۷ عمداً seed نکرد).
--
-- روش: دستی (روش ۲ docs/core/DATABASE_MIGRATIONS.md). شکلِ CreateTable/FK از
-- migrations/20261013000000_phase17_step5_period_close/migration.sql کپی شده
-- (idempotent: `DO $$ … EXCEPTION WHEN duplicate_object` برای enum، `IF NOT EXISTS`
-- برای جدول/ایندکس/ستون، بررسی pg_constraint برای FK)؛ idiom ستون‌افزودنِ
-- idempotent روی جدول موجود از
-- migrations/20261015000000_phase17_step5_period_reopen/migration.sql
-- (`ADD COLUMN IF NOT EXISTS`).

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateEnum
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE "DepreciationMethod" AS ENUM ('STRAIGHT_LINE', 'DECLINING_BALANCE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "AssetStatus" AS ENUM ('ACTIVE', 'DISPOSED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "AssetDisposalKind" AS ENUM ('SALE', 'SCRAP', 'LOSS');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DepreciationCoverage" AS ENUM ('NO_ASSET_REGISTER', 'COVERED', 'PARTIAL');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateTable
-- ─────────────────────────────────────────────────────────────────────────────

-- گروه دارایی، و جای جدول مادهٔ ۱۴۹. هیچ ردیفی seed نمی‌شود — بالا را ببینید.
CREATE TABLE IF NOT EXISTS "AssetGroup" (
    "id"                       TEXT NOT NULL,
    "organizationId"           TEXT NOT NULL,
    "name"                     TEXT NOT NULL,
    "defaultMethod"            "DepreciationMethod" NOT NULL DEFAULT 'STRAIGHT_LINE',
    "defaultUsefulLifeYears"   INTEGER,
    "defaultAnnualRatePercent" INTEGER,
    "taxTableRef"              TEXT,
    "isActive"                 BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "AssetGroup_pkey" PRIMARY KEY ("id")
);

-- کارت دارایی. ق۱: مستقل از فاکتور خرید — cost هرگز وارد purchasesValue/cogs نمی‌شود.
CREATE TABLE IF NOT EXISTS "FixedAsset" (
    "id"                           TEXT NOT NULL,
    "organizationId"               TEXT NOT NULL,
    "assetGroupId"                 TEXT,
    "name"                         TEXT NOT NULL,
    "code"                         TEXT,
    "supplierId"                   TEXT,
    "acquiredAt"                   TIMESTAMP(3) NOT NULL,
    "cost"                         INTEGER NOT NULL,
    "salvageValue"                 INTEGER NOT NULL DEFAULT 0,
    "method"                       "DepreciationMethod" NOT NULL DEFAULT 'STRAIGHT_LINE',
    "usefulLifeYears"              INTEGER,
    "annualRatePercent"            INTEGER,
    "depreciationStartJalaliYear"  INTEGER NOT NULL,
    "depreciationStartJalaliMonth" INTEGER NOT NULL,
    "priorAccumulatedDepreciation" INTEGER NOT NULL DEFAULT 0,
    "status"                       "AssetStatus" NOT NULL DEFAULT 'ACTIVE',
    "note"                         TEXT,
    "createdById"                  TEXT NOT NULL,
    "createdAt"                    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FixedAsset_pkey" PRIMARY KEY ("id")
);

-- اجرای ماهانهٔ استهلاک — یک ماه جلالی واحد اجراست، نه فصل.
CREATE TABLE IF NOT EXISTS "DepreciationRun" (
    "id"              TEXT NOT NULL,
    "organizationId"  TEXT NOT NULL,
    "jalaliYear"      INTEGER NOT NULL,
    "jalaliMonth"     INTEGER NOT NULL,
    "periodStart"     TIMESTAMP(3) NOT NULL,
    "periodEnd"       TIMESTAMP(3) NOT NULL,
    "totalAmount"     INTEGER NOT NULL,
    "expenseDocId"    TEXT NOT NULL,
    "entriesPostedAt" TIMESTAMP(3),
    "createdById"     TEXT NOT NULL,
    "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DepreciationRun_pkey" PRIMARY KEY ("id")
);

-- یک ردیف به‌ازای هر دارایی در هر اجرا — ممیزی‌پذیر، نه فقط جمع run.
-- عمداً organizationId ندارد؛ از راه runId به سازمان می‌رسد.
CREATE TABLE IF NOT EXISTS "DepreciationEntry" (
    "id"               TEXT NOT NULL,
    "runId"            TEXT NOT NULL,
    "assetId"          TEXT NOT NULL,
    "amount"           INTEGER NOT NULL,
    "openingBookValue" INTEGER NOT NULL,
    "closingBookValue" INTEGER NOT NULL,

    CONSTRAINT "DepreciationEntry_pkey" PRIMARY KEY ("id")
);

-- فروش و کنارگذاری. یک دارایی یک بار واگذار می‌شود (یکتایی assetId پایین).
CREATE TABLE IF NOT EXISTS "AssetDisposal" (
    "id"                  TEXT NOT NULL,
    "organizationId"      TEXT NOT NULL,
    "assetId"             TEXT NOT NULL,
    "disposedAt"          TIMESTAMP(3) NOT NULL,
    "kind"                "AssetDisposalKind" NOT NULL,
    "proceeds"            INTEGER NOT NULL DEFAULT 0,
    "bookValueAtDisposal" INTEGER NOT NULL,
    "result"              INTEGER NOT NULL,
    "expenseDocId"        TEXT,
    "note"                TEXT,
    "createdById"         TEXT NOT NULL,
    "createdAt"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssetDisposal_pkey" PRIMARY KEY ("id")
);

-- ─────────────────────────────────────────────────────────────────────────────
-- AlterTable — ستون‌های تازه روی مدل‌های موجود (بند ۳-۵ سند)
-- ─────────────────────────────────────────────────────────────────────────────

-- ق۲: آوردهٔ سرمایه‌گذار برای خرید دارایی ثابت قابل‌ثبت بماند.
ALTER TABLE "PaymentOut" ADD COLUMN IF NOT EXISTS "fixedAssetId" TEXT;

-- ق۵: نشانِ «این سند را سیستم ساخته» — ویرایش/حذفش رد می‌شود.
ALTER TABLE "ExpenseDoc" ADD COLUMN IF NOT EXISTS "depreciationRunId" TEXT;
ALTER TABLE "ExpenseDoc" ADD COLUMN IF NOT EXISTS "assetDisposalId" TEXT;

-- ق۵: دستهٔ «استهلاک دارایی ثابت» نباید stage اش عوض یا حذف شود.
ALTER TABLE "ExpenseCategory" ADD COLUMN IF NOT EXISTS "isSystem" BOOLEAN NOT NULL DEFAULT false;

-- بند ۷: گیت ماژول، پیش‌فرض خاموش — سه نصب موجود یک‌شبه تغییر نبینند.
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "featureFixedAssets" BOOLEAN NOT NULL DEFAULT false;

-- بند ۵-۴: تفکیک نمایشی periodExpenses، نه کسر اضافه (🔴 کامنت کامل در schema.prisma).
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "depreciationExpense" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "depreciationCoverage" "DepreciationCoverage" NOT NULL DEFAULT 'NO_ASSET_REGISTER';

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateIndex
-- ─────────────────────────────────────────────────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS "AssetGroup_organizationId_name_key" ON "AssetGroup"("organizationId", "name");
CREATE INDEX IF NOT EXISTS "AssetGroup_organizationId_idx" ON "AssetGroup"("organizationId");

-- فقط وقتی code پر است (Postgres یکتایی روی NULL را رد نمی‌کند — همان رفتار خواسته‌شده).
CREATE UNIQUE INDEX IF NOT EXISTS "FixedAsset_organizationId_code_key" ON "FixedAsset"("organizationId", "code");
CREATE INDEX IF NOT EXISTS "FixedAsset_organizationId_idx" ON "FixedAsset"("organizationId");
CREATE INDEX IF NOT EXISTS "FixedAsset_assetGroupId_idx" ON "FixedAsset"("assetGroupId");
CREATE INDEX IF NOT EXISTS "FixedAsset_supplierId_idx" ON "FixedAsset"("supplierId");
CREATE INDEX IF NOT EXISTS "FixedAsset_organizationId_status_idx" ON "FixedAsset"("organizationId", "status");

-- ایدمپوتنسیِ ساختاری اجرای ماهانه — تنها قید واقعی این بخش.
CREATE UNIQUE INDEX IF NOT EXISTS "DepreciationRun_organizationId_jalaliYear_jalaliMonth_key" ON "DepreciationRun"("organizationId", "jalaliYear", "jalaliMonth");
CREATE INDEX IF NOT EXISTS "DepreciationRun_organizationId_idx" ON "DepreciationRun"("organizationId");
-- یک run دقیقاً یک سند هزینه می‌سازد — دو run نباید یک سند را به اشتراک بگذارند.
CREATE UNIQUE INDEX IF NOT EXISTS "DepreciationRun_expenseDocId_key" ON "DepreciationRun"("expenseDocId");

CREATE UNIQUE INDEX IF NOT EXISTS "DepreciationEntry_runId_assetId_key" ON "DepreciationEntry"("runId", "assetId");
CREATE INDEX IF NOT EXISTS "DepreciationEntry_assetId_idx" ON "DepreciationEntry"("assetId");

CREATE UNIQUE INDEX IF NOT EXISTS "AssetDisposal_assetId_key" ON "AssetDisposal"("assetId");
CREATE INDEX IF NOT EXISTS "AssetDisposal_organizationId_idx" ON "AssetDisposal"("organizationId");
-- یک واگذاری دقیقاً یک سند زیان می‌سازد (وقتی اصلاً می‌سازد).
CREATE UNIQUE INDEX IF NOT EXISTS "AssetDisposal_expenseDocId_key" ON "AssetDisposal"("expenseDocId");

CREATE INDEX IF NOT EXISTS "PaymentOut_fixedAssetId_idx" ON "PaymentOut"("fixedAssetId");

-- نشانِ ق۵ روی ExpenseDoc یکتاست: یک سند حداکثر یک run/یک واگذاری را نشان می‌دهد.
CREATE UNIQUE INDEX IF NOT EXISTS "ExpenseDoc_depreciationRunId_key" ON "ExpenseDoc"("depreciationRunId");
CREATE UNIQUE INDEX IF NOT EXISTS "ExpenseDoc_assetDisposalId_key" ON "ExpenseDoc"("assetDisposalId");

-- ─────────────────────────────────────────────────────────────────────────────
-- AddForeignKey
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AssetGroup_organizationId_fkey') THEN
    ALTER TABLE "AssetGroup" ADD CONSTRAINT "AssetGroup_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FixedAsset_organizationId_fkey') THEN
    ALTER TABLE "FixedAsset" ADD CONSTRAINT "FixedAsset_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FixedAsset_assetGroupId_fkey') THEN
    ALTER TABLE "FixedAsset" ADD CONSTRAINT "FixedAsset_assetGroupId_fkey" FOREIGN KEY ("assetGroupId") REFERENCES "AssetGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FixedAsset_supplierId_fkey') THEN
    ALTER TABLE "FixedAsset" ADD CONSTRAINT "FixedAsset_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FixedAsset_createdById_fkey') THEN
    ALTER TABLE "FixedAsset" ADD CONSTRAINT "FixedAsset_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepreciationRun_organizationId_fkey') THEN
    ALTER TABLE "DepreciationRun" ADD CONSTRAINT "DepreciationRun_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepreciationRun_expenseDocId_fkey') THEN
    ALTER TABLE "DepreciationRun" ADD CONSTRAINT "DepreciationRun_expenseDocId_fkey" FOREIGN KEY ("expenseDocId") REFERENCES "ExpenseDoc"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepreciationRun_createdById_fkey') THEN
    ALTER TABLE "DepreciationRun" ADD CONSTRAINT "DepreciationRun_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepreciationEntry_runId_fkey') THEN
    ALTER TABLE "DepreciationEntry" ADD CONSTRAINT "DepreciationEntry_runId_fkey" FOREIGN KEY ("runId") REFERENCES "DepreciationRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepreciationEntry_assetId_fkey') THEN
    ALTER TABLE "DepreciationEntry" ADD CONSTRAINT "DepreciationEntry_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "FixedAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AssetDisposal_organizationId_fkey') THEN
    ALTER TABLE "AssetDisposal" ADD CONSTRAINT "AssetDisposal_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AssetDisposal_assetId_fkey') THEN
    ALTER TABLE "AssetDisposal" ADD CONSTRAINT "AssetDisposal_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "FixedAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AssetDisposal_expenseDocId_fkey') THEN
    ALTER TABLE "AssetDisposal" ADD CONSTRAINT "AssetDisposal_expenseDocId_fkey" FOREIGN KEY ("expenseDocId") REFERENCES "ExpenseDoc"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AssetDisposal_createdById_fkey') THEN
    ALTER TABLE "AssetDisposal" ADD CONSTRAINT "AssetDisposal_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PaymentOut_fixedAssetId_fkey') THEN
    ALTER TABLE "PaymentOut" ADD CONSTRAINT "PaymentOut_fixedAssetId_fkey" FOREIGN KEY ("fixedAssetId") REFERENCES "FixedAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ExpenseDoc_depreciationRunId_fkey') THEN
    ALTER TABLE "ExpenseDoc" ADD CONSTRAINT "ExpenseDoc_depreciationRunId_fkey" FOREIGN KEY ("depreciationRunId") REFERENCES "DepreciationRun"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ExpenseDoc_assetDisposalId_fkey') THEN
    ALTER TABLE "ExpenseDoc" ADD CONSTRAINT "ExpenseDoc_assetDisposalId_fkey" FOREIGN KEY ("assetDisposalId") REFERENCES "AssetDisposal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- CHECK constraints — Prisma نمی‌تواند این‌ها را بیان کند
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  ALTER TABLE "DepreciationRun" ADD CONSTRAINT "DepreciationRun_jalaliMonth_range_check"
    CHECK ("jalaliMonth" BETWEEN 1 AND 12);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "FixedAsset" ADD CONSTRAINT "FixedAsset_cost_nonnegative_check"
    CHECK ("cost" >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "FixedAsset" ADD CONSTRAINT "FixedAsset_salvageValue_nonnegative_check"
    CHECK ("salvageValue" >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "FixedAsset" ADD CONSTRAINT "FixedAsset_salvageValue_lte_cost_check"
    CHECK ("salvageValue" <= "cost");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "FixedAsset" ADD CONSTRAINT "FixedAsset_priorAccumulatedDepreciation_nonnegative_check"
    CHECK ("priorAccumulatedDepreciation" >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "FixedAsset" ADD CONSTRAINT "FixedAsset_depreciationStartJalaliMonth_range_check"
    CHECK ("depreciationStartJalaliMonth" BETWEEN 1 AND 12);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AssetGroup" ADD CONSTRAINT "AssetGroup_defaultUsefulLifeYears_positive_check"
    CHECK ("defaultUsefulLifeYears" IS NULL OR "defaultUsefulLifeYears" > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
