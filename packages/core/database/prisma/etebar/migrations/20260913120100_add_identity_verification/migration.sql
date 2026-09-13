-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "IdentityCheckType" AS ENUM ('MOBILE_OWNERSHIP', 'NATIONAL_IDENTITY');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 CREATE TYPE "IdentityCheckOutcome" AS ENUM ('MATCHED', 'NOT_MATCHED', 'INVALID_INPUT', 'PROVIDER_ERROR', 'SKIPPED_RATE_LIMIT');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 CREATE TYPE "IdentityCheckContext" AS ENUM ('REGISTER', 'REGISTER_RETIRED', 'PROFILE', 'MOBILE_CHANGE', 'SHARE_PURCHASE', 'ADMIN');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 CREATE TYPE "IdentityReviewStatus" AS ENUM ('NONE', 'NEEDS_REVIEW', 'RESOLVED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "IdentityCheck" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT,
    "personnelId" TEXT,
    "type" "IdentityCheckType" NOT NULL,
    "context" "IdentityCheckContext" NOT NULL,
    "outcome" "IdentityCheckOutcome" NOT NULL,
    "mode" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "nationalCode" TEXT NOT NULL,
    "mobile" TEXT,
    "birthDate" TEXT,
    "registryFirstName" TEXT,
    "registryLastName" TEXT,
    "registryFatherName" TEXT,
    "registryAlive" BOOLEAN,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "providerRequestId" TEXT,
    "durationMs" INTEGER,
    "consent" BOOLEAN NOT NULL DEFAULT false,
    "actorUserId" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IdentityCheck_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "identityVerifiedAt" TIMESTAMP(3);
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "identityVerifiedNationalCode" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "identityVerifiedBirthDate" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "mobileVerifiedAt" TIMESTAMP(3);
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "mobileVerifiedNumber" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "mobileVerifiedNationalCode" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "identityReviewStatus" "IdentityReviewStatus" NOT NULL DEFAULT 'NONE';
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "identityReviewNote" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "IdentityCheck_personnelId_createdAt_idx" ON "IdentityCheck"("personnelId", "createdAt");
CREATE INDEX IF NOT EXISTS "IdentityCheck_nationalCode_createdAt_idx" ON "IdentityCheck"("nationalCode", "createdAt");
CREATE INDEX IF NOT EXISTS "IdentityCheck_mobile_createdAt_idx" ON "IdentityCheck"("mobile", "createdAt");
CREATE INDEX IF NOT EXISTS "IdentityCheck_ipAddress_createdAt_idx" ON "IdentityCheck"("ipAddress", "createdAt");
CREATE INDEX IF NOT EXISTS "IdentityCheck_createdAt_idx" ON "IdentityCheck"("createdAt");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'IdentityCheck_personnelId_fkey') THEN
        ALTER TABLE "IdentityCheck" ADD CONSTRAINT "IdentityCheck_personnelId_fkey"
        FOREIGN KEY ("personnelId") REFERENCES "Personnel"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
