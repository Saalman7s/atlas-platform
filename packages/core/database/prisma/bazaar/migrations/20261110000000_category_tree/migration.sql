-- فاز ۲۷ کارت ۰۱ (docs/bazaar/tasks/phase-27/cards/01.md): درخت گروه کالا با
-- path/depth ماتریالیزه + ستون‌های ارثی (تخفیف/کد/مالیات/حساب/حداقل‌موجودی).
-- «صفر تغییر رفتار» (SURVEY.md §۶، PACK.md §۱): parentId منبع حقیقت می‌ماند،
-- path/depth فقط از آن بک‌فیل می‌شوند. هیچ UPDATEای روی discountPercent زده
-- نمی‌شود — بند ۲ پایین را قبل از ویرایش این فایل بخوانید.

-- ============================================================================
-- ۱) کدگذاری per-گروه nullable می‌شود (Q6=الف+ب): گروهی که گروهِ کددار نیست
--    پیشوند/کد خودش را ندارد و از نزدیک‌ترین نیای کددار resolve می‌شود (کارت ۰۲).
--    UNIQUE دست‌نخورده می‌ماند — Postgres NULLها را متمایز می‌بیند.
-- ============================================================================
ALTER TABLE "Category" ALTER COLUMN "skuPrefix" DROP NOT NULL;
ALTER TABLE "Category" ALTER COLUMN "numericCode" DROP NOT NULL;

-- ============================================================================
-- ۲) 🔴 discountPercent → nullable، بدون هیچ UPDATE. هر ردیف موجود همان مقدار
--    امروزش را نگه می‌دارد، ۰ شامل. «۰» یعنی «تخفیف صفر»، «NULL» یعنی «ارث‌بر»
--    و فقط ردیف‌های تازه می‌توانند NULL باشند — تبدیل ۰های امروز به NULL یعنی
--    فرزندان لوازم‌التحریر (۲۰٪) فردا صبح بی‌صدا ۲۰٪ تخفیف می‌گیرند.
-- ============================================================================
-- DROP DEFAULT هم لازم است، نه فقط DROP NOT NULL: schema دیگر @default(0) ندارد
-- (اکنون صفر از ارث‌بری قابل تفکیک باید بماند) و اگر DEFAULT ۰ در کاتالوگ بماند، هر
-- INSERT خام که این ستون را نمی‌فرستد (نه کلاینت Prisma — چون آن صریح NULL می‌فرستد،
-- بلکه ابزار دیگری) بی‌صدا «۰» می‌گیرد، یعنی دقیقاً همان قرائتِ نادرستِ «ارث‌بر» که این
-- کارت می‌خواهد از «صفر صریح» جدا نگه دارد. این فقط فراداده را عوض می‌کند — هیچ ردیف
-- موجودی نوشته نمی‌شود.
ALTER TABLE "Category" ALTER COLUMN "discountPercent" DROP NOT NULL;
ALTER TABLE "Category" ALTER COLUMN "discountPercent" DROP DEFAULT;

-- ============================================================================
-- ۳) ستون‌های جدید ساده — همه nullable یا با default بی‌اثر، صفر تغییر رفتار
-- ============================================================================
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "description" TEXT;
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "taxRatePercent" INTEGER;
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "isTaxExempt" BOOLEAN;
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "minStockQty" INTEGER;

-- ============================================================================
-- ۴) اتصالات حسابداری per-گروه (Q4=ب) — چهار نقش مستقل روی همان مدل Account
-- ============================================================================
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "salesAccountId" TEXT;
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "cogsAccountId" TEXT;
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "inventoryAccountId" TEXT;
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "vatAccountId" TEXT;

DO $$ BEGIN
  ALTER TABLE "Category" ADD CONSTRAINT "Category_salesAccountId_fkey"
    FOREIGN KEY ("salesAccountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Category" ADD CONSTRAINT "Category_cogsAccountId_fkey"
    FOREIGN KEY ("cogsAccountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Category" ADD CONSTRAINT "Category_inventoryAccountId_fkey"
    FOREIGN KEY ("inventoryAccountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Category" ADD CONSTRAINT "Category_vatAccountId_fkey"
    FOREIGN KEY ("vatAccountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS "Category_salesAccountId_idx" ON "Category"("salesAccountId");
CREATE INDEX IF NOT EXISTS "Category_cogsAccountId_idx" ON "Category"("cogsAccountId");
CREATE INDEX IF NOT EXISTS "Category_inventoryAccountId_idx" ON "Category"("inventoryAccountId");
CREATE INDEX IF NOT EXISTS "Category_vatAccountId_idx" ON "Category"("vatAccountId");

-- ============================================================================
-- ۵) مسیر درختی ماتریالیزه (SURVEY.md §۶) — زنجیرهٔ idهای نیاکان، نه slug/name
--    (رنیم هرگز path را بازنویسی نمی‌کند)، با "/" در ابتدا و انتها. عمق = تعداد
--    نیاکان، ریشه = ۰. بک‌فیل با یک WITH RECURSIVE روی parentId موجود؛ سپس NOT NULL.
-- ============================================================================
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "path" TEXT;
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "depth" INTEGER NOT NULL DEFAULT 0;

WITH RECURSIVE "categoryTree" AS (
  SELECT "id", '/' || "id" || '/' AS "path", 0 AS "depth"
  FROM "Category"
  WHERE "parentId" IS NULL

  UNION ALL

  SELECT c."id", ct."path" || c."id" || '/' AS "path", ct."depth" + 1 AS "depth"
  FROM "Category" c
  JOIN "categoryTree" ct ON c."parentId" = ct."id"
)
UPDATE "Category" c
SET "path" = ct."path", "depth" = ct."depth"
FROM "categoryTree" ct
WHERE c."id" = ct."id";

ALTER TABLE "Category" ALTER COLUMN "path" SET NOT NULL;

CREATE INDEX IF NOT EXISTS "Category_organizationId_path_idx" ON "Category"("organizationId", "path");

-- 🔴 تنها دفاعِ مؤثر در برابر یک UPDATE دستی که درخت را ناهم‌خوان بگذارد، همین
-- CHECK است — کد تنها نویسندهٔ دیتابیس نیست (الگوی گرفته‌شده از
-- 20260905140000_phase17_expense_category_stage_and_parent/migration.sql).
DO $$ BEGIN
  ALTER TABLE "Category" ADD CONSTRAINT "Category_path_contains_own_id_check"
    CHECK ("path" LIKE '%/' || "id" || '/');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
