-- فاز ۳ (تکمیلی) — سفیدلیست پرسنل شرکت پشتیبان.
-- تا پیش از این ثبت‌نام باز بود و هر کد ملی ۱۰رقمی سهم شرکت می‌گرفت.
-- الگوی idempotent طبق docs/core/DATABASE_MIGRATIONS.md.

-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "SponsorMemberGroup" AS ENUM ('OFFICIAL', 'DIRECT_CONTRACT', 'CONTRACTOR');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "SponsorMember" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sponsorCompanyId" TEXT NOT NULL,
    "nationalId" TEXT,
    "personnelNo" TEXT,
    "fullName" TEXT NOT NULL,
    "group" "SponsorMemberGroup" NOT NULL,
    "jobTitle" TEXT,
    "contractTitle" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sourceBatch" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SponsorMember_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "SponsorBeneficiary" ADD COLUMN IF NOT EXISTS "memberId" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "SponsorMember_organizationId_sponsorCompanyId_idx" ON "SponsorMember"("organizationId", "sponsorCompanyId");
-- ⚠️ NULL در Postgres با NULL برابر نیست، پس ردیف‌های بدون کد ملی (شاغلين پیمانکاری) و
-- بدون شمارهٔ پرسنلی هم‌دیگر را نقض نمی‌کنند — همین رفتار مورد نظر است.
CREATE UNIQUE INDEX IF NOT EXISTS "SponsorMember_sponsorCompanyId_nationalId_key" ON "SponsorMember"("sponsorCompanyId", "nationalId");
CREATE UNIQUE INDEX IF NOT EXISTS "SponsorMember_sponsorCompanyId_personnelNo_key" ON "SponsorMember"("sponsorCompanyId", "personnelNo");
CREATE INDEX IF NOT EXISTS "SponsorBeneficiary_memberId_idx" ON "SponsorBeneficiary"("memberId");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SponsorMember_organizationId_fkey') THEN
        ALTER TABLE "SponsorMember" ADD CONSTRAINT "SponsorMember_organizationId_fkey"
        FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SponsorMember_sponsorCompanyId_fkey') THEN
        ALTER TABLE "SponsorMember" ADD CONSTRAINT "SponsorMember_sponsorCompanyId_fkey"
        FOREIGN KEY ("sponsorCompanyId") REFERENCES "SponsorCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- ON DELETE SET NULL عمدی: حذف یک عضو از فهرست نباید دفترِ مصرف سقف و فاکتورهای
-- تاریخی‌اش را پاک کند.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SponsorBeneficiary_memberId_fkey') THEN
        ALTER TABLE "SponsorBeneficiary" ADD CONSTRAINT "SponsorBeneficiary_memberId_fkey"
        FOREIGN KEY ("memberId") REFERENCES "SponsorMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
