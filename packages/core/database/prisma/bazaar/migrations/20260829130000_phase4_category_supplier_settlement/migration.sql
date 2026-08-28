-- فاز ۴ (docs/bazaar/features/suppliers-and-settlement.md): دسته‌بندی + تأمین‌کننده اجباری روی
-- Product، SKU/بارکد محلی per-دسته، اسنپ‌شات تسویه روی InvoiceItem.
-- نوشته‌شده دستی (نه prisma migrate dev --create-only) چون آن دستور در محیط غیرتعاملی
-- کانتینر روی داده‌های موجود fail می‌کند (ستون‌های اجباری بدون مقدار پیش‌فرض روی جدول‌های
-- غیرخالی). خوانده و بازبینی‌شده پیش از اجرا طبق دستور سعید — فقط ADD/UPDATE/SET NOT NULL،
-- بدون هیچ DROP یا RESET.

-- ============================================================================
-- ۱) Category: ستون‌های جدید per-دسته
-- ============================================================================
ALTER TABLE "Category" ADD COLUMN "skuPrefix" TEXT;
ALTER TABLE "Category" ADD COLUMN "numericCode" INTEGER;
ALTER TABLE "Category" ADD COLUMN "localBarcodeSeq" INTEGER NOT NULL DEFAULT 0;

-- چهار دستهٔ اصلی سند (بند ۳ و ۵) برای هر سازمان موجود — idempotent با شرط NOT EXISTS
-- روی slug، پس اجرای دوباره این migration (که نباید رخ دهد، ولی برای اطمینان) بی‌اثر است.
INSERT INTO "Category" ("id", "organizationId", "name", "slug", "skuPrefix", "numericCode", "localBarcodeSeq", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, o.id, v.name, v.slug, v."skuPrefix", v."numericCode", 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Organization" o
CROSS JOIN (VALUES
  ('لوازم‌التحریر',      'lavazem-tahrir',      'تحریر', 1),
  ('مواد غذایی سالم',   'mavad-ghazaei-salem', 'سالم',  2),
  ('هایپرمارکت',        'hypermarket',          'هایپر', 3),
  ('پوشاک',             'poushak',              'پوشاک', 4)
) AS v(name, slug, "skuPrefix", "numericCode")
WHERE NOT EXISTS (
  SELECT 1 FROM "Category" c WHERE c."organizationId" = o.id AND c.slug = v.slug
);

-- ============================================================================
-- ۲) Product: ستون‌های جدید + اجباری‌شدن categoryId
-- ============================================================================
ALTER TABLE "Product" ADD COLUMN "supplierId" TEXT;
ALTER TABLE "Product" ADD COLUMN "skuSeq" INTEGER;

-- Backfill دسته: همهٔ ۱۶۸ کالای موجود از قبل از این فاز categoryId نداشتند (بررسی شد،
-- صفر ردیف Category هم موجود بود) — به «لوازم‌التحریر» وصل می‌شوند چون تنها دو فاکتور
-- نمونه‌ای که تا این لحظه import شده‌اند (docs/bazaar/file-samples/شرکت گاز*.pdf) قلم
-- لوازم‌التحریرند.
UPDATE "Product" p
SET "categoryId" = c."id"
FROM "Category" c
WHERE p."categoryId" IS NULL
  AND c."organizationId" = p."organizationId"
  AND c."slug" = 'lavazem-tahrir';

-- Backfill تأمین‌کننده: قدیمی‌ترین Supplier همان سازمان (در داده‌های فعلی، دقیقاً یکی
-- هست: «شرکت گاز» — همان تأمین‌کنندهٔ دو فاکتور نمونه). اگر سازمانی هیچ Supplier نداشت
-- (فقط برای اطمینان، در داده‌های فعلی رخ نمی‌دهد)، یک Supplier نگه‌دارندهٔ «نامشخص»
-- ساخته می‌شود تا ستون اجباری نشکند؛ ادمین بعداً می‌تواند کالاها را به تأمین‌کنندهٔ
-- درست منتقل کند.
INSERT INTO "Supplier" ("id", "organizationId", "name", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, p."organizationId", 'نامشخص', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Product" p
WHERE p."supplierId" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "Supplier" s WHERE s."organizationId" = p."organizationId")
GROUP BY p."organizationId"
ON CONFLICT ("organizationId", "name") DO NOTHING;

UPDATE "Product" p
SET "supplierId" = (
  SELECT s.id FROM "Supplier" s
  WHERE s."organizationId" = p."organizationId"
  ORDER BY s."createdAt" ASC
  LIMIT 1
)
WHERE p."supplierId" IS NULL;

-- Backfill شمارندهٔ SKU: عدد ترتیبی per (organizationId, categoryId) بر مبنای createdAt —
-- SKUهای فعلی («BZ-00001»...) عوض نمی‌شوند، فقط این ستون عددی برای تولید SKUهای بعدی پر می‌شود.
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (
    PARTITION BY "organizationId", "categoryId" ORDER BY "createdAt" ASC, id ASC
  ) AS rn
  FROM "Product"
  WHERE "skuSeq" IS NULL
)
UPDATE "Product" p SET "skuSeq" = ranked.rn
FROM ranked WHERE ranked.id = p.id;

ALTER TABLE "Category" ALTER COLUMN "skuPrefix" SET NOT NULL;
ALTER TABLE "Category" ALTER COLUMN "numericCode" SET NOT NULL;
ALTER TABLE "Category" ADD CONSTRAINT "Category_organizationId_skuPrefix_key" UNIQUE ("organizationId", "skuPrefix");
ALTER TABLE "Category" ADD CONSTRAINT "Category_organizationId_numericCode_key" UNIQUE ("organizationId", "numericCode");

ALTER TABLE "Product" ALTER COLUMN "categoryId" SET NOT NULL;
ALTER TABLE "Product" ALTER COLUMN "supplierId" SET NOT NULL;
ALTER TABLE "Product" ALTER COLUMN "skuSeq" SET NOT NULL;

-- categoryId دیگر nullable نیست؛ ON DELETE SET NULL دیگر معتبر نیست (پیش‌فرض Prisma برای
-- رابطهٔ اجباری هم RESTRICT است — با رفتار مسدودسازی حذف در app/api/categories/[id]/route.ts هم‌خوان)
ALTER TABLE "Product" DROP CONSTRAINT "Product_categoryId_fkey";
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Product" ADD CONSTRAINT "Product_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "Product_organizationId_supplierId_idx" ON "Product"("organizationId", "supplierId");
CREATE INDEX "Product_organizationId_categoryId_skuSeq_idx" ON "Product"("organizationId", "categoryId", "skuSeq");

-- ============================================================================
-- ۳) InvoiceItem: اسنپ‌شات تسویه (بند ۴)
-- ============================================================================
ALTER TABLE "InvoiceItem" ADD COLUMN "supplierId" TEXT;
ALTER TABLE "InvoiceItem" ADD COLUMN "purchaseUnitCost" INTEGER;

-- Backfill تنها ردیف قدیمی موجود (دادهٔ آزمایشی dev) از وضعیت فعلی محصولش — یک تقریب
-- best-effort است چون اسنپ‌شات واقعی لحظهٔ فروش برای رکوردهای پیش از این migration وجود ندارد.
UPDATE "InvoiceItem" ii
SET "supplierId" = p."supplierId", "purchaseUnitCost" = COALESCE(p."purchasePrice", 0)
FROM "Product" p
WHERE ii."productId" = p."id" AND ii."supplierId" IS NULL;

ALTER TABLE "InvoiceItem" ALTER COLUMN "supplierId" SET NOT NULL;
ALTER TABLE "InvoiceItem" ALTER COLUMN "purchaseUnitCost" SET NOT NULL;
ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "InvoiceItem_supplierId_idx" ON "InvoiceItem"("supplierId");
