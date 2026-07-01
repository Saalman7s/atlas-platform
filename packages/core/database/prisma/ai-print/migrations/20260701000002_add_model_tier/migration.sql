-- AlterTable: Order — add modelTier
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "modelTier" TEXT NOT NULL DEFAULT 'standard';

-- AlterTable: TenantProviderConfig — add premiumModel
ALTER TABLE "TenantProviderConfig" ADD COLUMN IF NOT EXISTS "premiumModel" TEXT;
