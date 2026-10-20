-- فاز ۲۱، افزودهٔ س۲ (۱۴۰۵/۰۷/۲۸): سود و زیان واگذاری دارایی ثابت غیرعملیاتی‌اند و
-- هر دو جزء netProfit‌اند.
-- spec: docs/bazaar/features/fixed-assets.md — بخش ۶ (بازنویسی‌شده) · بخش ۸ س۲ · س۷.
-- تصمیم: docs/bazaar/tasks/phase-21/PACK.md ق۱۰.
--
-- روش: دستی (روش ۲ docs/core/DATABASE_MIGRATIONS.md)، idiom از
-- migrations/20261019000000_phase21_fixed_assets/migration.sql کپی شده:
-- `ADD COLUMN IF NOT EXISTS` برای ستون‌های تازه، `CREATE INDEX IF NOT EXISTS` برای
-- ایندکس. `prisma migrate dev` اجرا نشد.

-- ─────────────────────────────────────────────────────────────────────────────
-- AlterTable — سه ستون غیرعملیاتی روی AccountingPeriod (🔴 کامنت کامل در schema.prisma)
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "operatingProfit" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "nonOperatingIncome" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "AccountingPeriod" ADD COLUMN IF NOT EXISTS "nonOperatingExpense" INTEGER NOT NULL DEFAULT 0;

-- ─────────────────────────────────────────────────────────────────────────────
-- Backfill — یک عبارت، و عمداً بی‌اثر (ق۱۰): زیر قاعدهٔ قدیم زیان واگذاری داخل
-- periodExpenses بود و سود هیچ‌جا، پس اتحاد تازه برای هر ردیف موجود با دو ستون
-- غیرعملیاتی صفر از قبل برقرار است. هیچ دورهٔ بستهٔ بازنویسی نمی‌شود، هیچ
-- ProfitDistribution دست نمی‌خورد (بند ۸ س۷).
-- ─────────────────────────────────────────────────────────────────────────────
UPDATE "AccountingPeriod" SET "operatingProfit" = "grossProfit" - "periodExpenses";

-- اثبات بی‌اثر بودن backfill روی دوره‌های بسته — راه‌اندازی قطع می‌کند، نه کامنتی که
-- امیدوار است. اگر این شکست بخورد یعنی فرضِ «زیر قاعدهٔ قدیم اتحاد تازه از قبل
-- برقرار است» برای این پایگاه‌داده نادرست بوده و باید دستی بررسی شود، نه که migration
-- بی‌صدا یک netProfit فریزشده را جابه‌جا کند.
DO $$ DECLARE bad INT; BEGIN
  SELECT count(*) INTO bad FROM "AccountingPeriod"
    WHERE status = 'CLOSED' AND "operatingProfit" <> "netProfit";
  IF bad > 0 THEN RAISE EXCEPTION 'backfill: % closed period(s) violate netProfit = operatingProfit', bad; END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateIndex — کارت ۲۲ هر دوره یک‌بار AssetDisposal را روی [organizationId,
-- disposedAt] range-scan می‌کند؛ امروز تنها ایندکس [organizationId] است
-- (schema.prisma، قبل از این migration).
-- ─────────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS "AssetDisposal_organizationId_disposedAt_idx" ON "AssetDisposal"("organizationId", "disposedAt");
