-- AlterTable
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "birthPlace" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "emergencyPhone" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "idBookletImageUrl" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "nationalCardImageUrl" TEXT;
