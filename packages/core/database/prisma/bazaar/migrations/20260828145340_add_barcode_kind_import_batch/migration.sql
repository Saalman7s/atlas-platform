-- CreateEnum
CREATE TYPE "BarcodeKind" AS ENUM ('UNIT', 'PACK', 'LOCAL');

-- CreateEnum
CREATE TYPE "ImportBatchStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ImportRowStatus" AS ENUM ('NEW', 'DUPLICATE', 'PROBLEM');

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "nameNormalized" TEXT NOT NULL,
ADD COLUMN     "noBarcode" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "purchasePrice" INTEGER,
ADD COLUMN     "supplierCode" TEXT,
ADD COLUMN     "unit" TEXT;

-- AlterTable
ALTER TABLE "ProductBarcode" ADD COLUMN     "kind" "BarcodeKind" NOT NULL DEFAULT 'UNIT',
ADD COLUMN     "label" TEXT,
ADD COLUMN     "packQty" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "ImportBatch" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "status" "ImportBatchStatus" NOT NULL DEFAULT 'PENDING',
    "invoiceDate" TEXT,
    "uploadedById" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedAt" TIMESTAMP(3),
    "totalRows" INTEGER NOT NULL DEFAULT 0,
    "newCount" INTEGER NOT NULL DEFAULT 0,
    "duplicateCount" INTEGER NOT NULL DEFAULT 0,
    "problemCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ImportBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportBatchItem" (
    "id" TEXT NOT NULL,
    "importBatchId" TEXT NOT NULL,
    "rowIndex" INTEGER NOT NULL,
    "supplierCode" TEXT,
    "rawName" TEXT NOT NULL,
    "nameNormalized" TEXT NOT NULL,
    "unit" TEXT,
    "qty" INTEGER NOT NULL,
    "unitPrice" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "discountAmount" INTEGER NOT NULL DEFAULT 0,
    "netAmount" INTEGER NOT NULL,
    "packQty" INTEGER,
    "status" "ImportRowStatus" NOT NULL,
    "problemReason" TEXT,
    "matchedProductId" TEXT,
    "productId" TEXT,

    CONSTRAINT "ImportBatchItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ImportBatch_organizationId_idx" ON "ImportBatch"("organizationId");

-- CreateIndex
CREATE INDEX "ImportBatch_uploadedById_idx" ON "ImportBatch"("uploadedById");

-- CreateIndex
CREATE INDEX "ImportBatchItem_importBatchId_idx" ON "ImportBatchItem"("importBatchId");

-- CreateIndex
CREATE UNIQUE INDEX "Product_organizationId_nameNormalized_key" ON "Product"("organizationId", "nameNormalized");

-- AddForeignKey
ALTER TABLE "ImportBatch" ADD CONSTRAINT "ImportBatch_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportBatch" ADD CONSTRAINT "ImportBatch_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportBatchItem" ADD CONSTRAINT "ImportBatchItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportBatchItem" ADD CONSTRAINT "ImportBatchItem_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

