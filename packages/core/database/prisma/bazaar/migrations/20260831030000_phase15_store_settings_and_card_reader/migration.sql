-- فاز ۱۵: تنظیمات فروشگاه (نصب چندفروشگاهی) + ترمینال کارتخوان (فاز ۱۱).
-- تولیدشده با prisma migrate diff، فقط ADD — هیچ DROP یا تغییر مخربی ندارد.

-- CreateEnum
CREATE TYPE "MoneyUnit" AS ENUM ('RIAL', 'TOMAN');

-- CreateEnum
CREATE TYPE "CardReaderDriver" AS ENUM ('MANUAL', 'MOCK', 'HTTP_JSON', 'TCP_RAW');

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "cashRoundingStep" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "featureExhibition" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "featureSponsor" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "receiptFooter" TEXT,
ADD COLUMN     "receiptLogoUrl" TEXT,
ADD COLUMN     "storeAddress" TEXT,
ADD COLUMN     "storeDisplayName" TEXT,
ADD COLUMN     "storePhone" TEXT;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "cardReaderTerminalId" TEXT,
ADD COLUMN     "refId" TEXT,
ADD COLUMN     "settledAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "CardReaderTerminal" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "driver" "CardReaderDriver" NOT NULL DEFAULT 'MANUAL',
    "host" TEXT,
    "port" INTEGER,
    "terminalCode" TEXT,
    "merchantCode" TEXT,
    "authToken" TEXT,
    "amountUnit" "MoneyUnit" NOT NULL DEFAULT 'RIAL',
    "timeoutSeconds" INTEGER NOT NULL DEFAULT 90,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CardReaderTerminal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CardReaderTerminal_organizationId_idx" ON "CardReaderTerminal"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "CardReaderTerminal_organizationId_name_key" ON "CardReaderTerminal"("organizationId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_refId_key" ON "Payment"("refId");

-- CreateIndex
CREATE INDEX "Payment_organizationId_status_idx" ON "Payment"("organizationId", "status");

-- AddForeignKey
ALTER TABLE "CardReaderTerminal" ADD CONSTRAINT "CardReaderTerminal_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_cardReaderTerminalId_fkey" FOREIGN KEY ("cardReaderTerminalId") REFERENCES "CardReaderTerminal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

