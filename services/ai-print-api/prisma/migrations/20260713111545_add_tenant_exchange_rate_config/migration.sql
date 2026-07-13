-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "exchangeRateApiUrl" TEXT;
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "exchangeRateApiHeader" TEXT;
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "exchangeRateApiJsonPath" TEXT;
