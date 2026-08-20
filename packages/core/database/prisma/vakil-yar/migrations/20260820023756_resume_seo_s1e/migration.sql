-- S1-E: فضای رزومه‌ی وکلا و سئو — رجوع به docs/vakil-yar/features/RESUME_SEO.md

-- ── ProfileStatus: حذف APPROVED/REJECTED (تصمیم S1-E — تأیید = انتشار فوری، رد = بازگشت به DRAFT) ──
-- هیچ رکورد واقعی‌ای هنوز با این وضعیت‌ها وجود ندارد (فیچر تازه در حال ساخت است)
ALTER TABLE "LawyerProfile" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "LawyerProfile" ALTER COLUMN "status" TYPE TEXT USING ("status"::TEXT);
UPDATE "LawyerProfile" SET "status" = 'DRAFT' WHERE "status" NOT IN ('DRAFT', 'SUBMITTED', 'PUBLISHED');
DROP TYPE IF EXISTS "ProfileStatus";
CREATE TYPE "ProfileStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'PUBLISHED');
ALTER TABLE "LawyerProfile" ALTER COLUMN "status" TYPE "ProfileStatus" USING ("status"::"ProfileStatus");
ALTER TABLE "LawyerProfile" ALTER COLUMN "status" SET DEFAULT 'DRAFT';

-- ── مدیریت پلتفرم (مستقل از Tenant) ──
DO $$ BEGIN
 CREATE TYPE "PlatformRole" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'SUPPORT');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "PlatformAdmin" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "PlatformRole" NOT NULL,
    "grantedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PlatformAdmin_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PlatformAdmin_userId_key" ON "PlatformAdmin"("userId");
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PlatformAdmin_userId_fkey') THEN
        ALTER TABLE "PlatformAdmin" ADD CONSTRAINT "PlatformAdmin_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS "PlatformPermissionGrant" (
    "id" TEXT NOT NULL,
    "platformAdminId" TEXT NOT NULL,
    "capability" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PlatformPermissionGrant_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PlatformPermissionGrant_platformAdminId_capability_key" ON "PlatformPermissionGrant"("platformAdminId", "capability");
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PlatformPermissionGrant_platformAdminId_fkey') THEN
        ALTER TABLE "PlatformPermissionGrant" ADD CONSTRAINT "PlatformPermissionGrant_platformAdminId_fkey"
        FOREIGN KEY ("platformAdminId") REFERENCES "PlatformAdmin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- ── LawyerProfile: فیلدهای جدید رزومه ──
ALTER TABLE "LawyerProfile" ADD COLUMN IF NOT EXISTS "province" TEXT;
ALTER TABLE "LawyerProfile" ADD COLUMN IF NOT EXISTS "barAssociation" TEXT;
ALTER TABLE "LawyerProfile" ADD COLUMN IF NOT EXISTS "practiceStartYear" INTEGER;
ALTER TABLE "LawyerProfile" ADD COLUMN IF NOT EXISTS "serviceMethods" TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE "LawyerProfile" ADD COLUMN IF NOT EXISTS "officeAddress" TEXT;
ALTER TABLE "LawyerProfile" ADD COLUMN IF NOT EXISTS "officeMapUrl" TEXT;
ALTER TABLE "LawyerProfile" ADD COLUMN IF NOT EXISTS "workingHours" TEXT;
ALTER TABLE "LawyerProfile" ADD COLUMN IF NOT EXISTS "contactPhone" TEXT;
ALTER TABLE "LawyerProfile" ADD COLUMN IF NOT EXISTS "contactEmail" TEXT;
ALTER TABLE "LawyerProfile" ADD COLUMN IF NOT EXISTS "caseHighlights" TEXT;
ALTER TABLE "LawyerProfile" DROP COLUMN IF EXISTS "yearsOfExperience";

-- ── جداول ساختاریافته‌ی سوابق رزومه ──
CREATE TABLE IF NOT EXISTS "LawyerEducation" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "degree" TEXT NOT NULL,
    "fieldOfStudy" TEXT,
    "institution" TEXT NOT NULL,
    "graduationYear" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LawyerEducation_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "LawyerEducation_profileId_idx" ON "LawyerEducation"("profileId");
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LawyerEducation_profileId_fkey') THEN
        ALTER TABLE "LawyerEducation" ADD CONSTRAINT "LawyerEducation_profileId_fkey"
        FOREIGN KEY ("profileId") REFERENCES "LawyerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS "LawyerWorkExperience" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "startYear" INTEGER,
    "endYear" INTEGER,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LawyerWorkExperience_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "LawyerWorkExperience_profileId_idx" ON "LawyerWorkExperience"("profileId");
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LawyerWorkExperience_profileId_fkey') THEN
        ALTER TABLE "LawyerWorkExperience" ADD CONSTRAINT "LawyerWorkExperience_profileId_fkey"
        FOREIGN KEY ("profileId") REFERENCES "LawyerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS "LawyerCertification" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "issuer" TEXT,
    "year" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LawyerCertification_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "LawyerCertification_profileId_idx" ON "LawyerCertification"("profileId");
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LawyerCertification_profileId_fkey') THEN
        ALTER TABLE "LawyerCertification" ADD CONSTRAINT "LawyerCertification_profileId_fkey"
        FOREIGN KEY ("profileId") REFERENCES "LawyerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS "LawyerPublication" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT,
    "year" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LawyerPublication_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "LawyerPublication_profileId_idx" ON "LawyerPublication"("profileId");
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LawyerPublication_profileId_fkey') THEN
        ALTER TABLE "LawyerPublication" ADD CONSTRAINT "LawyerPublication_profileId_fkey"
        FOREIGN KEY ("profileId") REFERENCES "LawyerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS "LawyerLanguage" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "level" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LawyerLanguage_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "LawyerLanguage_profileId_idx" ON "LawyerLanguage"("profileId");
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LawyerLanguage_profileId_fkey') THEN
        ALTER TABLE "LawyerLanguage" ADD CONSTRAINT "LawyerLanguage_profileId_fkey"
        FOREIGN KEY ("profileId") REFERENCES "LawyerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS "LawyerAssociationMembership" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LawyerAssociationMembership_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "LawyerAssociationMembership_profileId_idx" ON "LawyerAssociationMembership"("profileId");
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LawyerAssociationMembership_profileId_fkey') THEN
        ALTER TABLE "LawyerAssociationMembership" ADD CONSTRAINT "LawyerAssociationMembership_profileId_fkey"
        FOREIGN KEY ("profileId") REFERENCES "LawyerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;
