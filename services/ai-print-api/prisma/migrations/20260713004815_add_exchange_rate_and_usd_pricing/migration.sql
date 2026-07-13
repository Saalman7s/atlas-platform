-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "manualUsdToTomanRate" INTEGER;

-- AlterTable
ALTER TABLE "TenantProviderConfig" ADD COLUMN     "costUsdPremium" DOUBLE PRECISION,
ADD COLUMN     "costUsdStandard" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "ExchangeRate" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "rateToman" INTEGER NOT NULL,
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExchangeRate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ExchangeRate_key_key" ON "ExchangeRate"("key");
