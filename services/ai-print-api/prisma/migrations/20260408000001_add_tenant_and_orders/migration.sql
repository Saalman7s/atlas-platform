-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PROCESSING', 'PREVIEW_READY', 'PAID', 'PRINT_READY', 'COMPLETED', 'FAILED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "JobStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "Priority" AS ENUM ('NORMAL', 'URGENT');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "FileType" AS ENUM ('ORIGINAL', 'PREVIEW', 'HQ', 'PRINT_READY');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateTable: Tenant
CREATE TABLE IF NOT EXISTS "Tenant" (
    "id"            TEXT NOT NULL,
    "name"          TEXT NOT NULL,
    "slug"          TEXT NOT NULL,
    "domain"        TEXT,
    "apiToken"      TEXT NOT NULL,
    "webhookSecret" TEXT NOT NULL,
    "webhookUrl"    TEXT,
    "settings"      JSONB NOT NULL DEFAULT '{}',
    "isActive"      BOOLEAN NOT NULL DEFAULT true,
    "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"     TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Tenant_slug_key" ON "Tenant"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "Tenant_apiToken_key" ON "Tenant"("apiToken");

-- CreateTable: InputFile
CREATE TABLE IF NOT EXISTS "InputFile" (
    "id"        TEXT NOT NULL,
    "tenantId"  TEXT NOT NULL,
    "bucket"    TEXT NOT NULL,
    "key"       TEXT NOT NULL,
    "mimeType"  TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256"    TEXT NOT NULL,
    "metadata"  JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InputFile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "InputFile_tenantId_sha256_key" ON "InputFile"("tenantId", "sha256");

-- CreateTable: Order
CREATE TABLE IF NOT EXISTS "Order" (
    "id"            TEXT NOT NULL,
    "tenantId"      TEXT NOT NULL,
    "externalId"    TEXT,
    "status"        "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "priority"      "Priority" NOT NULL DEFAULT 'NORMAL',
    "services"      JSONB NOT NULL,
    "customPrompt"  TEXT,
    "outputCount"   INTEGER NOT NULL DEFAULT 1,
    "totalPrice"    INTEGER,
    "pricingDetail" JSONB,
    "inputFileId"   TEXT,
    "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"     TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Order_tenantId_externalId_key" ON "Order"("tenantId", "externalId");

-- CreateTable: Job
CREATE TABLE IF NOT EXISTS "Job" (
    "id"          TEXT NOT NULL,
    "orderId"     TEXT NOT NULL,
    "status"      "JobStatus" NOT NULL DEFAULT 'PENDING',
    "provider"    TEXT,
    "prompt"      TEXT NOT NULL,
    "inputFileId" TEXT,
    "attempts"    INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "result"      JSONB,
    "error"       TEXT,
    "startedAt"   TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"   TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);

-- CreateTable: File
CREATE TABLE IF NOT EXISTS "File" (
    "id"        TEXT NOT NULL,
    "orderId"   TEXT NOT NULL,
    "type"      "FileType" NOT NULL,
    "bucket"    TEXT NOT NULL,
    "key"       TEXT NOT NULL,
    "mimeType"  TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "metadata"  JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "File_pkey" PRIMARY KEY ("id")
);

-- CreateTable: PricingRule
CREATE TABLE IF NOT EXISTS "PricingRule" (
    "id"          TEXT NOT NULL,
    "tenantId"    TEXT NOT NULL,
    "serviceType" TEXT NOT NULL,
    "basePrice"   INTEGER NOT NULL,
    "modifiers"   JSONB NOT NULL,
    "isActive"    BOOLEAN NOT NULL DEFAULT true,
    "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"   TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PricingRule_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey: InputFile -> Tenant
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InputFile_tenantId_fkey') THEN
        ALTER TABLE "InputFile" ADD CONSTRAINT "InputFile_tenantId_fkey"
        FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: Order -> Tenant
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Order_tenantId_fkey') THEN
        ALTER TABLE "Order" ADD CONSTRAINT "Order_tenantId_fkey"
        FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: Order -> InputFile
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Order_inputFileId_fkey') THEN
        ALTER TABLE "Order" ADD CONSTRAINT "Order_inputFileId_fkey"
        FOREIGN KEY ("inputFileId") REFERENCES "InputFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: Job -> Order
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Job_orderId_fkey') THEN
        ALTER TABLE "Job" ADD CONSTRAINT "Job_orderId_fkey"
        FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: Job -> InputFile
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Job_inputFileId_fkey') THEN
        ALTER TABLE "Job" ADD CONSTRAINT "Job_inputFileId_fkey"
        FOREIGN KEY ("inputFileId") REFERENCES "InputFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: File -> Order
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'File_orderId_fkey') THEN
        ALTER TABLE "File" ADD CONSTRAINT "File_orderId_fkey"
        FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: PricingRule -> Tenant
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PricingRule_tenantId_fkey') THEN
        ALTER TABLE "PricingRule" ADD CONSTRAINT "PricingRule_tenantId_fkey"
        FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;
