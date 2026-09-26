-- فاز ۲۴ گام ۱ (۱۴۰۵/۰۷/۰۴): سامانهٔ جامع حسابداری — دفاتر، دورهٔ مالی، سرفصل حساب‌ها
-- چهارسطحی و تفصیلی شناور. تصمیم‌ها: docs/bazaar/tasks/phase-24/PACK.md (ت۱..ت۱۱).
--
-- 🔴 همهٔ جدول‌های تازه امروز در هر سازمان dev خالی‌اند — این migration هیچ دادهٔ
-- موجودی را از دست نمی‌دهد.
--
-- روش انتخاب‌شده: دستی (روش ۲ سند DATABASE_MIGRATIONS.md) — `prisma migrate dev` با
-- drift موجود و نامرتبط بین دو migration «phase7_payments_shift» (چک‌سام‌های
-- ثبت‌شده در _prisma_migrations با محتوای فعلی فایل‌ها نمی‌خوانند) رد شد و
-- «migrate reset» دادهٔ dev را پاک می‌کرد. این SQL از
-- `prisma migrate diff --from-config-datasource --to-schema=... --script`
-- تولید و دستی بازبینی شده — فقط قسمت مربوط به این کارت، بدون خطِ
-- `DROP INDEX "Recipe_outputProductId_idx"` که diff هم پیشنهاد داد: آن یک drift
-- قدیمی و کاملاً نامرتبط با حسابداری است (گزارش‌شده در PACK، فیکس نشده — مالکیتش
-- بیرون این کارت است).

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "AccountLevel" AS ENUM ('GROUP', 'KOL', 'MOIN', 'TAFSILI');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "AccountNature" AS ENUM ('DEBIT', 'CREDIT');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "FiscalYearStatus" AS ENUM ('OPEN', 'CLOSED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "ChartVariant" AS ENUM ('RETAIL', 'TRADING', 'MANUFACTURING');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- AlterTable: ت۷ — گیت ماژول؛ پیش‌فرض false تا سه نصب موجود چیزی تغییریافته نبینند
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "featureAccounting" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "chartVariant" "ChartVariant";

-- CreateTable: ت۲ — رسمی/غیررسمی Boolean، بدون enum دو‌مقداری؛ تعداد دفتر پویاست
CREATE TABLE IF NOT EXISTS "BookSet" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isOfficial" BOOLEAN NOT NULL DEFAULT false,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookSet_pkey" PRIMARY KEY ("id")
);

-- CreateTable: ت۱ — دفتر روی FiscalYear می‌نشیند، نه روی Account
CREATE TABLE IF NOT EXISTS "FiscalYear" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "bookSetId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "status" "FiscalYearStatus" NOT NULL DEFAULT 'OPEN',
    "closedAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FiscalYear_pkey" PRIMARY KEY ("id")
);

-- CreateTable: ت۵ — چهار سطح نام‌دار و ثابت؛ ت۱ — بدون bookSetId
CREATE TABLE IF NOT EXISTS "Account" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "level" "AccountLevel" NOT NULL,
    "nature" "AccountNature" NOT NULL,
    "parentId" TEXT,
    "systemKey" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable: ت۶ — بُعد تفصیلی؛ key عمداً String نه enum
CREATE TABLE IF NOT EXISTS "SubsidiaryType" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubsidiaryType_pkey" PRIMARY KEY ("id")
);

-- CreateTable: بند «مهم» ۱ — supplierId امروز، customerId عمداً نه (فاز ۸)
CREATE TABLE IF NOT EXISTS "SubsidiaryAccount" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "subsidiaryTypeId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "supplierId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubsidiaryAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable: «معین ۱۲۰۱ تفصیلی از بُعد مشتری می‌پذیرد»
CREATE TABLE IF NOT EXISTS "AccountSubsidiaryBinding" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "subsidiaryTypeId" TEXT NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccountSubsidiaryBinding_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BookSet_organizationId_idx" ON "BookSet"("organizationId");
CREATE UNIQUE INDEX IF NOT EXISTS "BookSet_organizationId_code_key" ON "BookSet"("organizationId", "code");

CREATE INDEX IF NOT EXISTS "FiscalYear_organizationId_idx" ON "FiscalYear"("organizationId");
CREATE INDEX IF NOT EXISTS "FiscalYear_bookSetId_idx" ON "FiscalYear"("bookSetId");
CREATE UNIQUE INDEX IF NOT EXISTS "FiscalYear_bookSetId_title_key" ON "FiscalYear"("bookSetId", "title");

CREATE INDEX IF NOT EXISTS "Account_organizationId_idx" ON "Account"("organizationId");
CREATE INDEX IF NOT EXISTS "Account_parentId_idx" ON "Account"("parentId");
CREATE INDEX IF NOT EXISTS "Account_organizationId_level_idx" ON "Account"("organizationId", "level");
CREATE UNIQUE INDEX IF NOT EXISTS "Account_organizationId_code_key" ON "Account"("organizationId", "code");
CREATE UNIQUE INDEX IF NOT EXISTS "Account_organizationId_systemKey_key" ON "Account"("organizationId", "systemKey");

CREATE INDEX IF NOT EXISTS "SubsidiaryType_organizationId_idx" ON "SubsidiaryType"("organizationId");
CREATE UNIQUE INDEX IF NOT EXISTS "SubsidiaryType_organizationId_key_key" ON "SubsidiaryType"("organizationId", "key");

CREATE INDEX IF NOT EXISTS "SubsidiaryAccount_organizationId_idx" ON "SubsidiaryAccount"("organizationId");
CREATE INDEX IF NOT EXISTS "SubsidiaryAccount_subsidiaryTypeId_idx" ON "SubsidiaryAccount"("subsidiaryTypeId");
CREATE INDEX IF NOT EXISTS "SubsidiaryAccount_supplierId_idx" ON "SubsidiaryAccount"("supplierId");
CREATE UNIQUE INDEX IF NOT EXISTS "SubsidiaryAccount_organizationId_subsidiaryTypeId_code_key" ON "SubsidiaryAccount"("organizationId", "subsidiaryTypeId", "code");

CREATE INDEX IF NOT EXISTS "AccountSubsidiaryBinding_accountId_idx" ON "AccountSubsidiaryBinding"("accountId");
CREATE INDEX IF NOT EXISTS "AccountSubsidiaryBinding_subsidiaryTypeId_idx" ON "AccountSubsidiaryBinding"("subsidiaryTypeId");
CREATE UNIQUE INDEX IF NOT EXISTS "AccountSubsidiaryBinding_accountId_subsidiaryTypeId_key" ON "AccountSubsidiaryBinding"("accountId", "subsidiaryTypeId");

-- AddForeignKey
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BookSet_organizationId_fkey') THEN
    ALTER TABLE "BookSet" ADD CONSTRAINT "BookSet_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FiscalYear_organizationId_fkey') THEN
    ALTER TABLE "FiscalYear" ADD CONSTRAINT "FiscalYear_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FiscalYear_bookSetId_fkey') THEN
    ALTER TABLE "FiscalYear" ADD CONSTRAINT "FiscalYear_bookSetId_fkey" FOREIGN KEY ("bookSetId") REFERENCES "BookSet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Account_organizationId_fkey') THEN
    ALTER TABLE "Account" ADD CONSTRAINT "Account_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Account_parentId_fkey') THEN
    ALTER TABLE "Account" ADD CONSTRAINT "Account_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SubsidiaryType_organizationId_fkey') THEN
    ALTER TABLE "SubsidiaryType" ADD CONSTRAINT "SubsidiaryType_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SubsidiaryAccount_organizationId_fkey') THEN
    ALTER TABLE "SubsidiaryAccount" ADD CONSTRAINT "SubsidiaryAccount_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SubsidiaryAccount_subsidiaryTypeId_fkey') THEN
    ALTER TABLE "SubsidiaryAccount" ADD CONSTRAINT "SubsidiaryAccount_subsidiaryTypeId_fkey" FOREIGN KEY ("subsidiaryTypeId") REFERENCES "SubsidiaryType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SubsidiaryAccount_supplierId_fkey') THEN
    ALTER TABLE "SubsidiaryAccount" ADD CONSTRAINT "SubsidiaryAccount_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AccountSubsidiaryBinding_accountId_fkey') THEN
    ALTER TABLE "AccountSubsidiaryBinding" ADD CONSTRAINT "AccountSubsidiaryBinding_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AccountSubsidiaryBinding_subsidiaryTypeId_fkey') THEN
    ALTER TABLE "AccountSubsidiaryBinding" ADD CONSTRAINT "AccountSubsidiaryBinding_subsidiaryTypeId_fkey" FOREIGN KEY ("subsidiaryTypeId") REFERENCES "SubsidiaryType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
