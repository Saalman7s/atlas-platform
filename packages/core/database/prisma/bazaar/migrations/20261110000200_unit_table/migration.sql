-- فاز ۲۷ کارت ۰۳ (docs/bazaar/tasks/phase-27/cards/03.md): جدول Unit به‌ازای سازمان
-- (Q8=ب، بازگشایی عمدی real-units.md §1)، ستون واحد دوم روی Product/PurchaseInvoiceItem
-- (Q9/Q27=الف) و مهاجرت برچسب‌های آزاد Product.unit به ردیف‌های Unit (Q23–Q25).
--
-- روش: دستی (روش ۲ docs/core/DATABASE_MIGRATIONS.md) — شکل idempotent از
-- 20261024000000_phase19_inventory_discrepancy/migration.sql کپی شده.
--
-- 🔴 «صفر تغییر رفتار» (SURVEY پیشین + بند زیر سند): هر ردیف Unit که این migration به
-- یک کالا متصل می‌کند factorToBase=1 دارد، پس stockQty/StockMove.qty/هر مقدار نمایشی
-- دقیقاً همان عدد صحیح می‌ماند. برچسب‌هایی که به واحد سیستمی غیر-۱ («کیلوگرم»، «تن»،
-- «لیتر»، «جفت»، «دوجین») می‌خوردند عمداً NULL می‌مانند — نقشهٔ کامل در پایین فایل.

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateEnum
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE "UnitDimension" AS ENUM ('WEIGHT', 'VOLUME', 'COUNT', 'LENGTH');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateTable
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "Unit" (
    "id"             TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "code"           TEXT NOT NULL,
    "name"           TEXT NOT NULL,
    "dimension"      "UnitDimension" NOT NULL,
    "factorToBase"   INTEGER NOT NULL,
    "decimals"       INTEGER NOT NULL,
    "isSystem"       BOOLEAN NOT NULL DEFAULT false,
    "isActive"       BOOLEAN NOT NULL DEFAULT true,
    "note"           TEXT,
    "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"      TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Unit_pkey" PRIMARY KEY ("id")
);

-- ─────────────────────────────────────────────────────────────────────────────
-- AlterTable — ستون‌های تازه روی مدل‌های موجود
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "unitId" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "secondaryUnitId" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "secondaryUnitFactor" INTEGER;

ALTER TABLE "PurchaseInvoiceItem" ADD COLUMN IF NOT EXISTS "secondaryUnitId" TEXT;
ALTER TABLE "PurchaseInvoiceItem" ADD COLUMN IF NOT EXISTS "secondaryUnitFactor" INTEGER;
ALTER TABLE "PurchaseInvoiceItem" ADD COLUMN IF NOT EXISTS "secondaryQty" INTEGER;

-- ─────────────────────────────────────────────────────────────────────────────
-- CreateIndex
-- ─────────────────────────────────────────────────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS "Unit_organizationId_code_key" ON "Unit"("organizationId", "code");
CREATE UNIQUE INDEX IF NOT EXISTS "Unit_organizationId_name_key" ON "Unit"("organizationId", "name");
CREATE INDEX IF NOT EXISTS "Unit_organizationId_idx" ON "Unit"("organizationId");

CREATE INDEX IF NOT EXISTS "Product_unitId_idx" ON "Product"("unitId");
CREATE INDEX IF NOT EXISTS "Product_secondaryUnitId_idx" ON "Product"("secondaryUnitId");
CREATE INDEX IF NOT EXISTS "PurchaseInvoiceItem_secondaryUnitId_idx" ON "PurchaseInvoiceItem"("secondaryUnitId");

-- ─────────────────────────────────────────────────────────────────────────────
-- AddForeignKey
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Unit_organizationId_fkey') THEN
    ALTER TABLE "Unit" ADD CONSTRAINT "Unit_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Product_unitId_fkey') THEN
    ALTER TABLE "Product" ADD CONSTRAINT "Product_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Product_secondaryUnitId_fkey') THEN
    ALTER TABLE "Product" ADD CONSTRAINT "Product_secondaryUnitId_fkey" FOREIGN KEY ("secondaryUnitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PurchaseInvoiceItem_secondaryUnitId_fkey') THEN
    ALTER TABLE "PurchaseInvoiceItem" ADD CONSTRAINT "PurchaseInvoiceItem_secondaryUnitId_fkey" FOREIGN KEY ("secondaryUnitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- داده — نُه واحد سیستمی به‌ازای سازمان (Q23=الف)
-- ═══════════════════════════════════════════════════════════════════════════
-- مقادیر از apps/bazaar/lib/units/catalog.ts (UNIT_CATALOG) کپی شده‌اند — کد، بُعد،
-- برچسب فارسی، ضریب به واحد پایهٔ همان بُعد. decimals از MAX_DECIMALS **به‌ازای بُعد**
-- می‌آید (Q26=ب): WEIGHT=۳، VOLUME=۳، COUNT=۰ — نه عدد ثابت روی هر ردیف؛ همین است که
-- باعث می‌شود گرم هم (مثل کیلوگرم) ۳ رقم اعشار بگیرد، نه صفر — ورودی‌ای که امروز اپ
-- می‌پذیرد با این migration رد نمی‌شود. idempotent با NOT EXISTS روی (organizationId, code)
-- — الگوی دقیقاً همان CROSS JOIN VALUES ... WHERE NOT EXISTS در
-- 20260829130000_phase4_category_supplier_settlement/migration.sql §۱.
INSERT INTO "Unit" ("id", "organizationId", "code", "name", "dimension", "factorToBase", "decimals", "isSystem", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, o.id, v.code, v.name, v.dimension::"UnitDimension", v."factorToBase", v.decimals, true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Organization" o
CROSS JOIN (VALUES
  ('GRAM',     'گرم',        'WEIGHT', 1,       3),
  ('KILOGRAM', 'کیلوگرم',    'WEIGHT', 1000,    3),
  ('TON',      'تن',         'WEIGHT', 1000000, 3),
  ('ML',       'میلی‌لیتر',  'VOLUME', 1,       3),
  ('CC',       'سی‌سی',      'VOLUME', 1,       3),
  ('LITER',    'لیتر',       'VOLUME', 1000,    3),
  ('PIECE',    'عدد',        'COUNT',  1,       0),
  ('PAIR',     'جفت',        'COUNT',  2,       0),
  ('DOZEN',    'دوجین',      'COUNT',  12,      0)
) AS v(code, name, dimension, "factorToBase", decimals)
WHERE NOT EXISTS (
  SELECT 1 FROM "Unit" u WHERE u."organizationId" = o.id AND u.code = v.code
);

-- ═══════════════════════════════════════════════════════════════════════════
-- مهاجرت برچسب (Q24=الف) — به‌ازای هر سازمان و هر برچسب غیر-NULL متمایز Product.unit
-- ═══════════════════════════════════════════════════════════════════════════

-- ۱) unitCode (امروز صفر ردیف non-null، نوشته‌شده برای ردیفی که تا لحظهٔ اجرا ثبت شود):
--    unitCode ⇒ ردیف سیستمی با همان code.
UPDATE "Product" p
SET "unitId" = u.id
FROM "Unit" u
WHERE u."organizationId" = p."organizationId"
  AND u."isSystem" = true
  AND u.code = p."unitCode"
  AND p."unitCode" IS NOT NULL
  AND p."unitId" IS NULL;

-- ۲) برچسب == نام یک ردیف سیستمی با factorToBase=1 (عدد/گرم/میلی‌لیتر/سی‌سی) ⇒ همان
--    ردیف. ضریب ۱، پس هیچ مقداری دوباره تفسیر نمی‌شود.
UPDATE "Product" p
SET "unitId" = u.id
FROM "Unit" u
WHERE u."organizationId" = p."organizationId"
  AND u."isSystem" = true
  AND u."factorToBase" = 1
  AND u.name = p."unit"
  AND p."unit" IS NOT NULL
  AND p."unitId" IS NULL;

-- ۳) برچسب == نام یک ردیف سیستمی با factorToBase <> 1 (کیلوگرم/تن/لیتر/جفت/دوجین) ⇒
--    🔴 عمداً هیچ کاری نمی‌شود — unitId همان NULL امروزی می‌ماند (DEFAULT_UNIT، COUNT
--    ضریب ۱). اتصال به آن ردیف سیستمی بی‌صدا هر مقدار ذخیره‌شده را ÷۱۰۰۰ (یا ÷۲، ÷۱۲)
--    در نمایش می‌کرد — تغییر رفتاری که کسی نخواسته. Q39 تصمیم بعدی برای همین ردیف‌هاست؛
--    شمارش آن‌ها در گزارش این کارت است، نه در این فایل.

-- ۴) باقی برچسب‌ها (نه unitCode، نه نام یک ردیف سیستمی) ⇒ یک ردیف COUNT تازه،
--    factorToBase=1، decimals=0، isSystem=false، per (organization, label) — چون
--    «بسته»/«جلد»/«طاقه» برچسب‌اند نه اندازه‌گیری (Q25=الف). code ردیف‌های آزاد برچسبی
--    معنایی ندارد (برخلاف نُه ردیف سیستمی بالا که code انگلیسی کاتالوگ است) — یک uuid
--    تصادفی مستقل می‌گیرد، چون فقط یکتایی per-سازمان لازم است، نه خوانایی یا برابری با id.
-- 🔴 gen_random_uuid() در SELECT بیرونی، بعد از DISTINCT درونی: اگر همان تابع داخل
-- همان ردیف DISTINCT می‌نشست، خودش uuid تصادفی را عضو ستون‌های DISTINCT می‌کرد و هر
-- سطر محصول (نه هر برچسب متمایز) یک ردیف Unit جدا می‌ساخت.
INSERT INTO "Unit" ("id", "organizationId", "code", "name", "dimension", "factorToBase", "decimals", "isSystem", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, d."organizationId", gen_random_uuid()::text, d."unit", 'COUNT'::"UnitDimension", 1, 0, false, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM (
  SELECT DISTINCT p."organizationId", p."unit"
  FROM "Product" p
  WHERE p."unit" IS NOT NULL
    AND p."unitId" IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM "Unit" u
      WHERE u."organizationId" = p."organizationId" AND u."isSystem" = true AND u.name = p."unit"
    )
) d
WHERE NOT EXISTS (
  SELECT 1 FROM "Unit" u WHERE u."organizationId" = d."organizationId" AND u.name = d."unit"
);

UPDATE "Product" p
SET "unitId" = u.id
FROM "Unit" u
WHERE u."organizationId" = p."organizationId"
  AND u."isSystem" = false
  AND u.name = p."unit"
  AND p."unit" IS NOT NULL
  AND p."unitId" IS NULL;
