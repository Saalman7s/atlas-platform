-- تأیید ثبت‌نام خارج از فهرست پرسنل (registration-v2 PACK.md «قرارداد مشترک کارت‌ها»)
-- Additive only: this runs against production with real data.
DO $$ BEGIN
 CREATE TYPE "RegistrationApprovalStatus" AS ENUM ('NONE', 'PENDING', 'APPROVED', 'REJECTED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- AlterTable
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "registrationApprovalStatus" "RegistrationApprovalStatus" NOT NULL DEFAULT 'NONE';
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "registrationRequestedAt" TIMESTAMP(3);
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "registrationReviewedAt" TIMESTAMP(3);
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "registrationReviewedById" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "registrationReviewNote" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "selfRegisteredOffRoster" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Personnel_registrationApprovalStatus_idx" ON "Personnel"("registrationApprovalStatus");
