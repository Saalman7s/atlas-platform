-- فاز ۱۷ گام ۳ — فرآوری و بسته‌بندی + ردیف‌های هزینهٔ پویا روی سند + پارامتری‌کردن
-- قاعدهٔ قیمت فروش.
-- سند: docs/bazaar/features/purchasing-costing-and-investors.md (بند ۳-۲، ۳-۳، ۴-۲)
--
-- الگوی idempotent طبق docs/core/DATABASE_MIGRATIONS.md.

-- ─────────────────────────────────────────────────────────────────────────────
-- ۱. حرکت انبار تولید
-- ─────────────────────────────────────────────────────────────────────────────
-- عمداً دو مقدار جدا از PURCHASE/SALE: کاردکس باید بتواند بگوید این حرکت «مصرف در
-- تولید» بوده نه فروش، وگرنه گزارش فروش و COGS دوره همدیگر را می‌خورند.
ALTER TYPE "StockMoveType" ADD VALUE IF NOT EXISTS 'PRODUCTION_IN';
ALTER TYPE "StockMoveType" ADD VALUE IF NOT EXISTS 'PRODUCTION_OUT';

-- ─────────────────────────────────────────────────────────────────────────────
-- ۲. تنظیمات قیمت‌گذاری — سازمان و override دسته (بخش ج)
-- ─────────────────────────────────────────────────────────────────────────────
-- 🔴 پیش‌فرض‌ها **مو به مو** رفتار امروز compute-sell-price.ts را بازتولید می‌کنند:
-- ضریب ۱.۶، آستانهٔ ۱۰۰٬۰۰۰، پلهٔ ۵٬۰۰۰ / ۱۰٬۰۰۰. هیچ سازمان موجودی تغییری نمی‌بیند.
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "pricingMarkupPercent" INTEGER NOT NULL DEFAULT 160;
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "pricingThreshold"     INTEGER NOT NULL DEFAULT 100000;
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "pricingStepBelow"     INTEGER NOT NULL DEFAULT 5000;
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "pricingStepAtOrAbove" INTEGER NOT NULL DEFAULT 10000;

-- nullable عمدی: «تعریف‌نشده» باید از «صفر» قابل تفکیک بماند — ضریب صفر یعنی قیمت
-- فروش صفر، در حالی که NULL یعنی «از سازمان ارث ببر».
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "pricingMarkupPercent" INTEGER;
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "pricingThreshold"     INTEGER;
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "pricingStepBelow"     INTEGER;
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "pricingStepAtOrAbove" INTEGER;

-- ─────────────────────────────────────────────────────────────────────────────
-- ۳. بهای تمام‌شدهٔ جاری روی کالا — عدد «تقریبیِ در-دسترس» کنار عدد رسمی دوره‌ای
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "currentUnitCost" INTEGER;

-- backfill از آخرین فاکتور خرید **تأییدشدهٔ** هر کالا. بدون این، محصولاتی که پیش از
-- این migration خرید خورده‌اند تا خرید بعدی‌شان مبنای قیمت‌گذاری نداشتند.
-- فقط ردیف‌های NULL پر می‌شوند، پس اجرای دوباره بی‌اثر است.
UPDATE "Product" p
SET "currentUnitCost" = latest."landedUnitCost"
FROM (
  SELECT DISTINCT ON (pii."productId")
         pii."productId", pii."landedUnitCost"
  FROM "PurchaseInvoiceItem" pii
  JOIN "PurchaseInvoice" pi ON pi."id" = pii."purchaseInvoiceId"
  WHERE pi."status" = 'CONFIRMED'
  ORDER BY pii."productId", pi."invoiceDate" DESC, pi."confirmedAt" DESC
) AS latest
WHERE p."id" = latest."productId" AND p."currentUnitCost" IS NULL;

-- ─────────────────────────────────────────────────────────────────────────────
-- ۴. فرمول و سند تولید
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE "ProductionStatus" AS ENUM ('DRAFT', 'CONFIRMED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "Recipe" (
  "id"              TEXT NOT NULL,
  "organizationId"  TEXT NOT NULL,
  "name"            TEXT NOT NULL,
  "outputProductId" TEXT NOT NULL,
  "outputQty"       INTEGER NOT NULL,
  "isActive"        BOOLEAN NOT NULL DEFAULT true,
  "note"            TEXT,
  "createdById"     TEXT NOT NULL,
  "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"       TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Recipe_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "RecipeInput" (
  "id"        TEXT NOT NULL,
  "recipeId"  TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "qty"       INTEGER NOT NULL,
  CONSTRAINT "RecipeInput_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ProductionOrder" (
  "id"              TEXT NOT NULL,
  "organizationId"  TEXT NOT NULL,
  "recipeId"        TEXT,
  "outputProductId" TEXT NOT NULL,
  "outputQty"       INTEGER NOT NULL,
  "status"          "ProductionStatus" NOT NULL DEFAULT 'DRAFT',
  "producedAt"      TIMESTAMP(3) NOT NULL,
  -- عدد دقیق و ممیزی‌پذیر: Σ ورودی‌ها + Σ ردیف‌های هزینه. outputUnitCost گردشدهٔ آن است
  -- و — مثل landedUnitCost در انحراف ۶ سند — ضربدر outputQty لزوماً به totalCost نمی‌رسد.
  "totalCost"       INTEGER NOT NULL DEFAULT 0,
  "outputUnitCost"  INTEGER NOT NULL DEFAULT 0,
  "note"            TEXT,
  "createdById"     TEXT NOT NULL,
  "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "confirmedAt"     TIMESTAMP(3),
  CONSTRAINT "ProductionOrder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ProductionInput" (
  "id"                   TEXT NOT NULL,
  "productionOrderId"    TEXT NOT NULL,
  "productId"            TEXT NOT NULL,
  "qty"                  INTEGER NOT NULL,
  "unitCost"             INTEGER NOT NULL,
  "amount"               INTEGER NOT NULL,
  -- کمبود ورودی: تولید بلاک نمی‌شود ولی کمبود همان لحظه ثبت می‌شود (تصمیم سعید).
  -- NULL یعنی کالا trackInventory ندارد — نه اینکه موجودی صفر بوده.
  "stockQtyAtProduction" INTEGER,
  "shortageQty"          INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "ProductionInput_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Recipe_organizationId_name_key" ON "Recipe"("organizationId", "name");
CREATE INDEX IF NOT EXISTS "Recipe_organizationId_idx" ON "Recipe"("organizationId");
CREATE INDEX IF NOT EXISTS "Recipe_outputProductId_idx" ON "Recipe"("outputProductId");
CREATE UNIQUE INDEX IF NOT EXISTS "RecipeInput_recipeId_productId_key" ON "RecipeInput"("recipeId", "productId");
CREATE INDEX IF NOT EXISTS "RecipeInput_productId_idx" ON "RecipeInput"("productId");
CREATE INDEX IF NOT EXISTS "ProductionOrder_organizationId_producedAt_idx" ON "ProductionOrder"("organizationId", "producedAt");
CREATE INDEX IF NOT EXISTS "ProductionOrder_outputProductId_idx" ON "ProductionOrder"("outputProductId");
CREATE INDEX IF NOT EXISTS "ProductionOrder_recipeId_idx" ON "ProductionOrder"("recipeId");
CREATE INDEX IF NOT EXISTS "ProductionInput_productionOrderId_idx" ON "ProductionInput"("productionOrderId");
CREATE INDEX IF NOT EXISTS "ProductionInput_productId_idx" ON "ProductionInput"("productId");

DO $$ BEGIN
  ALTER TABLE "Recipe" ADD CONSTRAINT "Recipe_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Recipe" ADD CONSTRAINT "Recipe_outputProductId_fkey"
    FOREIGN KEY ("outputProductId") REFERENCES "Product"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Recipe" ADD CONSTRAINT "Recipe_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "User"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "RecipeInput" ADD CONSTRAINT "RecipeInput_recipeId_fkey"
    FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON UPDATE CASCADE ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "RecipeInput" ADD CONSTRAINT "RecipeInput_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "Product"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ProductionOrder" ADD CONSTRAINT "ProductionOrder_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ProductionOrder" ADD CONSTRAINT "ProductionOrder_recipeId_fkey"
    FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON UPDATE CASCADE ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ProductionOrder" ADD CONSTRAINT "ProductionOrder_outputProductId_fkey"
    FOREIGN KEY ("outputProductId") REFERENCES "Product"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ProductionOrder" ADD CONSTRAINT "ProductionOrder_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "User"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ProductionInput" ADD CONSTRAINT "ProductionInput_productionOrderId_fkey"
    FOREIGN KEY ("productionOrderId") REFERENCES "ProductionOrder"("id") ON UPDATE CASCADE ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ProductionInput" ADD CONSTRAINT "ProductionInput_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "Product"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- ۵. ردیف هزینهٔ روی خودِ سند — بدون مکانیزم ذخیره‌سازی دوم
-- ─────────────────────────────────────────────────────────────────────────────
-- 🔴 ردیف هزینهٔ روی سند یک جدول جدید **نمی‌گیرد**. همان ExpenseDoc با
-- kind = PRODUCT_COST است که ۱۰۰٪ به سند مبدأ تخصیص می‌خورد؛ این دو ستون فقط
-- می‌گویند «این سند هزینه متعلق به آن سند است» تا با ویرایش/حذفش همراه شود.
-- اگر جدول جدا ساخته می‌شد، گزارش سود دوره باید هر دو را جمع می‌زد و روزی یکی
-- از قلم می‌افتاد.
ALTER TABLE "ExpenseDoc" ADD COLUMN IF NOT EXISTS "sourcePurchaseInvoiceId" TEXT;
ALTER TABLE "ExpenseDoc" ADD COLUMN IF NOT EXISTS "sourceProductionOrderId" TEXT;

CREATE INDEX IF NOT EXISTS "ExpenseDoc_sourcePurchaseInvoiceId_idx" ON "ExpenseDoc"("sourcePurchaseInvoiceId");
CREATE INDEX IF NOT EXISTS "ExpenseDoc_sourceProductionOrderId_idx" ON "ExpenseDoc"("sourceProductionOrderId");

DO $$ BEGIN
  ALTER TABLE "ExpenseDoc" ADD CONSTRAINT "ExpenseDoc_sourcePurchaseInvoiceId_fkey"
    FOREIGN KEY ("sourcePurchaseInvoiceId") REFERENCES "PurchaseInvoice"("id") ON UPDATE CASCADE ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ExpenseDoc" ADD CONSTRAINT "ExpenseDoc_sourceProductionOrderId_fkey"
    FOREIGN KEY ("sourceProductionOrderId") REFERENCES "ProductionOrder"("id") ON UPDATE CASCADE ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- یک سند هزینه نمی‌تواند هم‌زمان متعلق به یک فاکتور خرید و یک سند تولید باشد
DO $$ BEGIN
  ALTER TABLE "ExpenseDoc" ADD CONSTRAINT "ExpenseDoc_single_source_check"
    CHECK (NOT ("sourcePurchaseInvoiceId" IS NOT NULL AND "sourceProductionOrderId" IS NOT NULL));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- ۶. سرشکن: هدف می‌تواند سند تولید هم باشد
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE "ExpenseAllocation" ALTER COLUMN "purchaseInvoiceItemId" DROP NOT NULL;
ALTER TABLE "ExpenseAllocation" ADD COLUMN IF NOT EXISTS "productionOrderId" TEXT;

CREATE INDEX IF NOT EXISTS "ExpenseAllocation_productionOrderId_idx" ON "ExpenseAllocation"("productionOrderId");
CREATE UNIQUE INDEX IF NOT EXISTS "ExpenseAllocation_expenseDocId_productionOrderId_key"
  ON "ExpenseAllocation"("expenseDocId", "productionOrderId");

DO $$ BEGIN
  ALTER TABLE "ExpenseAllocation" ADD CONSTRAINT "ExpenseAllocation_productionOrderId_fkey"
    FOREIGN KEY ("productionOrderId") REFERENCES "ProductionOrder"("id") ON UPDATE CASCADE ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 🔴 **دقیقاً یکی** از دو هدف باید پر باشد. Prisma بیانی برای xor ندارد، پس این
-- ناوردا فقط این‌جا قابل تضمین است — و بدون آن یک ردیف سرشکنِ بی‌هدف می‌توانست
-- ساخته شود که در هیچ بهای تمام‌شده‌ای دیده نمی‌شد ولی در جمع هزینه‌ها بود.
DO $$ BEGIN
  ALTER TABLE "ExpenseAllocation" ADD CONSTRAINT "ExpenseAllocation_exactly_one_target_check"
    CHECK (("purchaseInvoiceItemId" IS NOT NULL)::int + ("productionOrderId" IS NOT NULL)::int = 1);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
