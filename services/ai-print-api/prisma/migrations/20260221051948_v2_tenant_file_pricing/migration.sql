-- CreateEnum
CREATE TYPE "FileType" AS ENUM ('ORIGINAL', 'PREVIEW', 'HQ', 'PRINT_READY');

-- AlterEnum
ALTER TYPE "OrderStatus" ADD VALUE 'PREVIEW_READY';
ALTER TYPE "OrderStatus" ADD VALUE 'PAID';
ALTER TYPE "OrderStatus" ADD VALUE 'PRINT_READY';
ALTER TYPE "OrderStatus" ADD VALUE 'CANCELLED';

-- CreateTable
CREATE TABLE "Tenant" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "domain" TEXT,
    "apiToken" TEXT NOT NULL,
    "webhookSecret" TEXT NOT NULL,
    "webhookUrl" TEXT,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

-- Seed a default tenant for existing rows.
INSERT INTO "Tenant" ("id", "name", "slug", "apiToken", "webhookSecret", "updatedAt")
SELECT 'tenant_default', 'Default Tenant', 'default', 'token-default', 'webhook-default', CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Tenant" WHERE "slug" = 'default');

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_slug_key" ON "Tenant"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_apiToken_key" ON "Tenant"("apiToken");

-- DropForeignKey
ALTER TABLE "Image" DROP CONSTRAINT "Image_orderId_fkey";

-- AlterTable
ALTER TABLE "Job"
ADD COLUMN "completedAt" TIMESTAMP(3),
ADD COLUMN "error" TEXT,
ADD COLUMN "maxAttempts" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN "prompt" TEXT NOT NULL DEFAULT 'Auto generated prompt',
ADD COLUMN "result" JSONB,
ADD COLUMN "startedAt" TIMESTAMP(3),
ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "provider" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Order"
DROP COLUMN "userId",
ADD COLUMN "customPrompt" TEXT,
ADD COLUMN "externalId" TEXT,
ADD COLUMN "outputCount" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "pricingDetail" JSONB,
ADD COLUMN "services" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN "tenantId" TEXT NOT NULL DEFAULT 'tenant_default';

-- CreateIndex
CREATE UNIQUE INDEX "Order_tenantId_externalId_key" ON "Order"("tenantId", "externalId");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- DropTable
DROP TABLE "Image";

-- DropEnum
DROP TYPE "ImageStatus";

-- CreateTable
CREATE TABLE "File" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "type" "FileType" NOT NULL,
    "bucket" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "File_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PricingRule" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "serviceType" TEXT NOT NULL,
    "basePrice" INTEGER NOT NULL,
    "modifiers" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PricingRule_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "File" ADD CONSTRAINT "File_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PricingRule" ADD CONSTRAINT "PricingRule_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
