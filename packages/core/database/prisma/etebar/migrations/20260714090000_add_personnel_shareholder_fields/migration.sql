-- AlterTable
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "serialNumber" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "membershipNumber" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "idBookletNumber" TEXT;
