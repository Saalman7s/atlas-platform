/*
  Warnings:

  - A unique constraint covering the columns `[appKey,externalWorkspaceId]` on the table `Tenant` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "TenantKind" AS ENUM ('WORDPRESS_SITE', 'ATLAS_APP_WORKSPACE');

-- CreateEnum
CREATE TYPE "UsageStatus" AS ENUM ('OK', 'PROVIDER_ERROR', 'QUOTA_EXCEEDED', 'REJECTED');

-- CreateEnum
CREATE TYPE "QuotaPeriod" AS ENUM ('DAILY', 'MONTHLY', 'YEARLY');

-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "appKey" TEXT,
ADD COLUMN     "externalWorkspaceId" TEXT,
ADD COLUMN     "kind" "TenantKind" NOT NULL DEFAULT 'WORDPRESS_SITE';

-- CreateTable
CREATE TABLE "UsageRecord" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "feature" TEXT NOT NULL,
    "unit" TEXT,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "modelTier" TEXT NOT NULL DEFAULT 'standard',
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "cachedTokens" INTEGER NOT NULL DEFAULT 0,
    "imageCount" INTEGER NOT NULL DEFAULT 0,
    "costUsd" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "priceRial" BIGINT NOT NULL DEFAULT 0,
    "usdRateUsed" INTEGER NOT NULL,
    "latencyMs" INTEGER,
    "status" "UsageStatus" NOT NULL DEFAULT 'OK',
    "errorCode" TEXT,
    "idempotencyKey" TEXT,
    "installationId" TEXT,
    "syncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UsageRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiQuota" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "period" "QuotaPeriod" NOT NULL DEFAULT 'MONTHLY',
    "limitRial" BIGINT NOT NULL,
    "warnAtPercent" INTEGER NOT NULL DEFAULT 80,
    "hardStop" BOOLEAN NOT NULL DEFAULT true,
    "planKey" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiQuota_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiQuotaCounter" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "period" "QuotaPeriod" NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "usedRial" BIGINT NOT NULL DEFAULT 0,
    "usedTokens" BIGINT NOT NULL DEFAULT 0,
    "callCount" INTEGER NOT NULL DEFAULT 0,
    "warnedAt" TIMESTAMP(3),
    "blockedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiQuotaCounter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UsageRecord_tenantId_createdAt_idx" ON "UsageRecord"("tenantId", "createdAt");

-- CreateIndex
CREATE INDEX "UsageRecord_tenantId_feature_createdAt_idx" ON "UsageRecord"("tenantId", "feature", "createdAt");

-- CreateIndex
CREATE INDEX "UsageRecord_provider_model_createdAt_idx" ON "UsageRecord"("provider", "model", "createdAt");

-- CreateIndex
CREATE INDEX "UsageRecord_syncedAt_idx" ON "UsageRecord"("syncedAt");

-- CreateIndex
CREATE UNIQUE INDEX "UsageRecord_tenantId_idempotencyKey_key" ON "UsageRecord"("tenantId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "AiQuota_tenantId_period_key" ON "AiQuota"("tenantId", "period");

-- CreateIndex
CREATE INDEX "AiQuotaCounter_tenantId_periodEnd_idx" ON "AiQuotaCounter"("tenantId", "periodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "AiQuotaCounter_tenantId_period_periodStart_key" ON "AiQuotaCounter"("tenantId", "period", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_appKey_externalWorkspaceId_key" ON "Tenant"("appKey", "externalWorkspaceId");

-- AddForeignKey
ALTER TABLE "UsageRecord" ADD CONSTRAINT "UsageRecord_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiQuota" ADD CONSTRAINT "AiQuota_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiQuotaCounter" ADD CONSTRAINT "AiQuotaCounter_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
