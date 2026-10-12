-- CreateEnum
CREATE TYPE "AiRoute" AS ENUM ('CLAUDE_CODE_OWNER', 'ANTHROPIC_API', 'OLLAMA');

-- AlterTable
ALTER TABLE "UsageRecord" ADD COLUMN     "route" "AiRoute",
ADD COLUMN     "subjectRef" TEXT;

-- CreateTable
CREATE TABLE "AiRouteGrant" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "subjectRef" TEXT,
    "route" "AiRoute" NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "model" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiRouteGrant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModelPrice" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "inputUsdPerMTok" DOUBLE PRECISION NOT NULL,
    "outputUsdPerMTok" DOUBLE PRECISION NOT NULL,
    "cacheWriteUsdPerMTok" DOUBLE PRECISION,
    "cacheReadUsdPerMTok" DOUBLE PRECISION,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "ModelPrice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AiRouteGrant_tenantId_subjectRef_route_key" ON "AiRouteGrant"("tenantId", "subjectRef", "route");

-- Hand-written: Postgres does not treat NULL as distinct in a unique index,
-- so the plain unique index above does NOT stop two workspace-default rows
-- (subjectRef = NULL) for the same tenant+route. Prisma schema language
-- cannot express a partial index, so this one is added by hand here, not in
-- schema.prisma -- see the comment above `model AiRouteGrant`.
CREATE UNIQUE INDEX "AiRouteGrant_tenantId_route_default_key" ON "AiRouteGrant"("tenantId", "route") WHERE "subjectRef" IS NULL;

-- CreateIndex
CREATE INDEX "ModelPrice_provider_model_isActive_idx" ON "ModelPrice"("provider", "model", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ModelPrice_provider_model_effectiveFrom_key" ON "ModelPrice"("provider", "model", "effectiveFrom");

-- CreateIndex
CREATE INDEX "UsageRecord_tenantId_subjectRef_createdAt_idx" ON "UsageRecord"("tenantId", "subjectRef", "createdAt");

-- AddForeignKey
ALTER TABLE "AiRouteGrant" ADD CONSTRAINT "AiRouteGrant_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
