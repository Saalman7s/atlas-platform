-- فاز ۲۷ کارت ۰۴ (معمار پاس ۳، ۱۴۰۵/۰۸/۱۹): ستون‌های اطلاعات پایهٔ کالا و برند و چهار
-- تنظیم سازمان — Q6/Q8/Q10–Q15/Q18/Q28/Q30-ب/Q31-ج/Q32/Q35.
--
-- 🔴 هر ستون این migration نالاپل (nullable) یا با @default برابر رفتار امروز است و
-- هیچ UPDATE ای روی ردیف موجود نمی‌رود — سه نصب موجود (~۲۱۰ کالا) هیچ تغییر رفتار
-- نمی‌بینند: type همه‌چیز GOOD می‌ماند، tracingMode همه NONE، featureTracing خاموش.
-- serialMandatoryAtSale=true و expiryWarnDays=30 بی‌اثرند تا featureTracing روشن شود.
--
-- الگوی idempotent طبق docs/core/DATABASE_MIGRATIONS.md (و copy reference کارت:
-- migrations/20260905140000_phase17_expense_category_stage_and_parent).

-- ─────────────────────────────────────────────────────────────────────────────
-- ۱. enum‌های تازه
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE "ItemType" AS ENUM ('GOOD', 'SERVICE');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "TracingMode" AS ENUM ('NONE', 'BATCH', 'SERIAL');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- ۲. Product — Q6/Q10/Q10-ب/Q11/Q13/Q14/Q15/Q28/Q32
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "type" "ItemType" NOT NULL DEFAULT 'GOOD';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "itemCode" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "taxRatePercent" INTEGER;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "isTaxExempt" BOOLEAN;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "moadianItemId" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "imageKey" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "minStockQty" INTEGER;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "note" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "shelfLifeDays" INTEGER;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "tracingMode" "TracingMode" NOT NULL DEFAULT 'NONE';

CREATE UNIQUE INDEX IF NOT EXISTS "Product_organizationId_itemCode_key" ON "Product"("organizationId", "itemCode");

-- 🔴 Q11=ب: خدمت نه موجودی دارد نه بارکد. الگوی copy reference («kind تابع محضِ
-- stage») همین‌جا هم صادق است: کد اپ تنها راه نوشتن در دیتابیس نیست، پس ناوردا در
-- خود دیتابیس می‌نشیند. امروز همهٔ ردیف‌های Product پیش از این ستون GOOD می‌شوند
-- (پیش‌فرض بالا) پس هیچ ردیفی نمی‌تواند ناقض باشد — شمارش تخلف پیش از migration: ۰.
DO $$ BEGIN
  ALTER TABLE "Product" ADD CONSTRAINT "Product_service_has_no_stock_check"
    CHECK (
      ("type" <> 'SERVICE')
      OR ("trackInventory" = false AND "stockQty" IS NULL AND "noBarcode" = true)
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- ۳. Brand — Q8=ب
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE "Brand" ADD COLUMN IF NOT EXISTS "code" TEXT;
ALTER TABLE "Brand" ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Brand" ADD COLUMN IF NOT EXISTS "logoKey" TEXT;
ALTER TABLE "Brand" ADD COLUMN IF NOT EXISTS "note" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "Brand_organizationId_code_key" ON "Brand"("organizationId", "code");

-- ─────────────────────────────────────────────────────────────────────────────
-- ۴. Organization — چهار تنظیم ردیابی (Q30-ب/Q31-ج/Q35) + Q18
-- ─────────────────────────────────────────────────────────────────────────────
-- Q35=الف: ردیابی کلید سازمان، عیناً الگوی featureAccounting/featureFixedAssets.
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "featureTracing" BOOLEAN NOT NULL DEFAULT false;
-- Q30-ب: پیش‌فرض «روشن» برای سه نصب و سازمان تازه — بی‌اثر تا featureTracing روشن شود.
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "serialMandatoryAtSale" BOOLEAN NOT NULL DEFAULT true;
-- Q31-ج=الف: پیش‌فرض هشدار نزدیک انقضا ۳۰ روز — بی‌اثر تا featureTracing روشن شود.
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "expiryWarnDays" INTEGER NOT NULL DEFAULT 30;

-- Q18=الف: گروه «افزودن سریع» هایپرمارکت به‌عنوان تنظیم سازمان. NULL = «هنوز
-- انتخاب نشده» ⟺ رفتار امروز (lookup سخت‌کدشدهٔ slug='hypermarket' در کارت ۱۷) بدون تغییر.
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "quickAddCategoryId" TEXT;

CREATE INDEX IF NOT EXISTS "Organization_quickAddCategoryId_idx" ON "Organization"("quickAddCategoryId");

DO $$ BEGIN
  ALTER TABLE "Organization" ADD CONSTRAINT "Organization_quickAddCategoryId_fkey"
    FOREIGN KEY ("quickAddCategoryId") REFERENCES "Category"("id") ON UPDATE CASCADE ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
