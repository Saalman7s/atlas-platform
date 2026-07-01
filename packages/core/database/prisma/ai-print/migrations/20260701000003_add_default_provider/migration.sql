-- AlterTable: Tenant — add defaultProvider
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "defaultProvider" TEXT NOT NULL DEFAULT 'gapgpt';

-- AlterTable: TenantProviderConfig — convert provider from enum to lowercase string
ALTER TABLE "TenantProviderConfig" ALTER COLUMN "provider" TYPE TEXT USING lower("provider"::TEXT);

-- Drop the enum (no longer needed — provider is now a free-form string)
DROP TYPE IF EXISTS "ProviderType";
