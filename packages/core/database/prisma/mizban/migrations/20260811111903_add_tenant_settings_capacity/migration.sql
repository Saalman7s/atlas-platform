-- AlterTable
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "maleCapacity" INTEGER;
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "femaleCapacity" INTEGER;
