-- فاز ۱۷ گام ۳ (اصلاح ۱۴۰۵/۰۶/۱۵، دو سؤال طراحی سعید): تاکسونومی دستهٔ هزینه.
--
-- سعید پرسید: (۱) «زمینه‌های هزینه در فاکتور خرید، تولید، بسته‌بندی اگر مشترک باشند،
-- زیرمجموعهٔ یک دستهٔ مادر ثبت شوند؟ مثلاً حمل و نقل در همه‌شان مشترک است.»
-- (۲) «دسته‌بندی هزینه‌ها هم داشته باشیم: خرید، تولید، بسته‌بندی، فروش — فرایندی.»
--
-- تصمیم: **دو بُعد مستقل**، نه یک درخت که هر دو را قاطی کند.
--   • نوع   (سلسله‌مراتبی، parentId) — هزینه چیست
--   • مرحله (تخت، stage)            — کجای فرایند رخ داده
--
-- چرا: «حمل و نقل» هم در خرید هست هم در فروش، ولی رفتار حسابداری‌شان **متضاد** است —
-- حمل ورودی وارد بهای تمام‌شده می‌شود و حمل فروش مستقیم از سود دوره کم می‌شود
-- (تصمیم ۳ سند). یک دستهٔ تخت مشترک یعنی اپراتور سر هر سند تصمیم حسابداری بگیرد.

-- ─────────────────────────────────────────────────────────────────────────────
-- ۱. بُعد «مرحله»
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE "ExpenseStage" AS ENUM ('PURCHASE', 'PRODUCTION', 'PACKAGING', 'SALES', 'OVERHEAD');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- پیش‌فرض OVERHEAD عمدی است: امن‌ترین حدس برای ردیف موجودِ ناشناخته، چون PERIOD_COST
-- می‌دهد و هزینه را وارد بهای تمام‌شده **نمی‌کند**. حدسِ اشتباه در جهت دیگر (وارد کردن
-- یک هزینهٔ دوره به بهای تمام‌شده) عدد سود را بی‌صدا خراب می‌کرد.
ALTER TABLE "ExpenseCategory" ADD COLUMN IF NOT EXISTS "stage" "ExpenseStage" NOT NULL DEFAULT 'OVERHEAD';

-- ─────────────────────────────────────────────────────────────────────────────
-- ۲. بُعد «نوع» — سلسله‌مراتب، دقیقاً الگوی Category.parentId
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE "ExpenseCategory" ADD COLUMN IF NOT EXISTS "parentId" TEXT;

CREATE INDEX IF NOT EXISTS "ExpenseCategory_parentId_idx" ON "ExpenseCategory"("parentId");
CREATE INDEX IF NOT EXISTS "ExpenseCategory_organizationId_stage_idx" ON "ExpenseCategory"("organizationId", "stage");

DO $$ BEGIN
  ALTER TABLE "ExpenseCategory" ADD CONSTRAINT "ExpenseCategory_parentId_fkey"
    FOREIGN KEY ("parentId") REFERENCES "ExpenseCategory"("id") ON UPDATE CASCADE ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- ۳. migrate ردیف‌های موجود dev
-- ─────────────────────────────────────────────────────────────────────────────
UPDATE "ExpenseCategory" SET "stage" = 'PURCHASE' WHERE "name" = 'حمل ورودی';
UPDATE "ExpenseCategory" SET "stage" = 'OVERHEAD' WHERE "name" = 'اجاره انبار';

-- هر ردیف دیگری که PRODUCT_COST بوده ولی مرحله‌اش را نمی‌دانیم: PURCHASE امن‌ترین است،
-- چون تنها مرحلهٔ PRODUCT_COST است که پیش از این فاز اصلاً وجود داشت.
UPDATE "ExpenseCategory"
SET "stage" = 'PURCHASE'
WHERE "kind" = 'PRODUCT_COST' AND "stage" = 'OVERHEAD';

-- ─────────────────────────────────────────────────────────────────────────────
-- ۴. 🔴 kind تابع محضِ stage — تناقض ساختاراً ناممکن
-- ─────────────────────────────────────────────────────────────────────────────
-- با دو فیلد مستقل، روزی کسی «حمل خروجی» را PRODUCT_COST می‌گذارد و بهای تمام‌شده
-- بی‌صدا غلط می‌شود. کد فقط از راه expenseKindForStage() می‌نویسد، ولی کد تنها راه
-- نوشتن در دیتابیس نیست — این CHECK حتی جلوی یک UPDATE دستی را هم می‌گیرد.
UPDATE "ExpenseCategory"
SET "kind" = CASE
  WHEN "stage" IN ('PURCHASE', 'PRODUCTION', 'PACKAGING') THEN 'PRODUCT_COST'::"ExpenseKind"
  ELSE 'PERIOD_COST'::"ExpenseKind"
END;

DO $$ BEGIN
  ALTER TABLE "ExpenseCategory" ADD CONSTRAINT "ExpenseCategory_kind_matches_stage_check"
    CHECK (
      ("stage" IN ('PURCHASE', 'PRODUCTION', 'PACKAGING') AND "kind" = 'PRODUCT_COST')
      OR
      ("stage" IN ('SALES', 'OVERHEAD') AND "kind" = 'PERIOD_COST')
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
