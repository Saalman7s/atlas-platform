-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ProviderType" AS ENUM ('OPENAI', 'GAPGPT', 'GEMINI', 'STABILITY');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "TenantProviderConfig" (
    "id"        TEXT NOT NULL,
    "tenantId"  TEXT NOT NULL,
    "provider"  "ProviderType" NOT NULL,
    "apiKey"    TEXT NOT NULL,
    "model"     TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TenantProviderConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "TenantProviderConfig_tenantId_provider_key"
    ON "TenantProviderConfig"("tenantId", "provider");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'TenantProviderConfig_tenantId_fkey'
    ) THEN
        ALTER TABLE "TenantProviderConfig"
            ADD CONSTRAINT "TenantProviderConfig_tenantId_fkey"
            FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id")
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
