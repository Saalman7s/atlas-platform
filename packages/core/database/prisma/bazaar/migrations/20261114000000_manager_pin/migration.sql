-- فاز ۲۷ کارت ۳۰ (docs/bazaar/tasks/phase-27/cards/30.md): «کد عبور مدیریت» — پاسخ
-- Q41 (=ب+ج) + Q41-ب (۱الف ۲الف ۳الف)، دو ردیف آخر جدول پایان
-- docs/bazaar/features/base-data.md. دومین و آخرین استثنای «موج ۱ تمام شد» (اولی
-- کارت ۲۸/۲۰۲۶۱۱۱۰۰۰۰۵۰۰) — پس از این کارت و ۳۱، هیچ کارت دیگری در فاز ۲۷ migration
-- اضافه نمی‌کند.
--
-- روش: دستی (روش ۲ docs/core/DATABASE_MIGRATIONS.md) — شکل idempotent از
-- 20261110000200_unit_table/migration.sql کپی شده.
--
-- سه نصب زنده، featureTracing = false روی همه. این migration یک جدول خالی می‌سازد
-- و پنج ستون nullable + یک enum اضافه می‌کند؛ هیچ ردیف موجودی نوشته نمی‌شود، هیچ
-- default عوض نمی‌شود، و تا وقتی مدیری خودش PIN تعیین نکند هیچ مسیری تغییر رفتار
-- نمی‌دهد. acceptance این کارت با diff شمارش ردیف (User/InvoiceItem/Invoice قبل و
-- بعد یکسان، ManagerPinAttempt و withpin صفر) همین را ثابت می‌کند.

-- ─────────────────────────────────────────────────────────────────────────────
-- ۱) User — «کد عبور مدیریت»، اعتبارنامهٔ سازمانی، نه اعتبارنامهٔ ورود. دامنهٔ
--    یکتایی organizationId همین کاربر است (Q41-ب «یکتا در سازمان»)؛ bcrypt نمک‌دار
--    است پس @@unique دیتابیسی ممکن نیست — یکتایی را فقط اپ می‌سازد (route PUT).
--    🔴 هیچ ایندکس تازه روی User — جدول کاربر در هر نصب چند ردیف است، این‌جا index
--    فقط DDL اضافه روی نصب زنده بود.
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "managerPinHash" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "managerPinLength" INTEGER;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "managerPinSetAt" TIMESTAMP(3);

-- ─────────────────────────────────────────────────────────────────────────────
-- ۲) InvoiceItem — چهارگانهٔ ردپای Q41-ب تکمیل شد (دو ستون کارت ۰۵ از قبل هست:
--    expiryOverrideReason، expiryOverrideById). enum به‌جای Boolean تا روش عبور از
--    انقضای بعدی بدون migration اضافه شود.
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE "ExpiryOverrideMethod" AS ENUM ('MANAGER_PIN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE "InvoiceItem" ADD COLUMN IF NOT EXISTS "expiryOverrideMethod" "ExpiryOverrideMethod";
ALTER TABLE "InvoiceItem" ADD COLUMN IF NOT EXISTS "expiryOverrideAt" TIMESTAMP(3);

-- ─────────────────────────────────────────────────────────────────────────────
-- ۳) ManagerPinAttempt — دفتر تلاش + مجوز یک‌بارمصرف عبور از انقضا (کارت ۳۱).
--    attemptedById/matchedUserId/productId/batchId عمداً بی FK — ارجاع سبک ممیزی،
--    همان قرارداد StockMove/expiryOverrideById بالا.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "ManagerPinAttempt" (
    "id"             TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "attemptedById"  TEXT NOT NULL,
    "matchedUserId"  TEXT,
    "success"        BOOLEAN NOT NULL,
    "productId"      TEXT,
    "batchId"        TEXT,
    "consumedAt"     TIMESTAMP(3),
    "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ManagerPinAttempt_pkey" PRIMARY KEY ("id")
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ManagerPinAttempt_organizationId_fkey') THEN
    ALTER TABLE "ManagerPinAttempt" ADD CONSTRAINT "ManagerPinAttempt_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

-- 🔴 دو index، نه یکی — عمدی: کلید گروه‌بندی قفل ۵ تلاشی Q45 هنوز باز است (به‌ازای
-- صندوق‌دار یا به‌ازای سازمان). هر دو از حالا هست تا پاسخ Q45 فقط یک خط query را در
-- کارت ۳۱ عوض کند، نه یک migration تازه.
CREATE INDEX IF NOT EXISTS "ManagerPinAttempt_organizationId_attemptedById_createdAt_idx"
  ON "ManagerPinAttempt"("organizationId", "attemptedById", "createdAt");
CREATE INDEX IF NOT EXISTS "ManagerPinAttempt_organizationId_createdAt_idx"
  ON "ManagerPinAttempt"("organizationId", "createdAt");
