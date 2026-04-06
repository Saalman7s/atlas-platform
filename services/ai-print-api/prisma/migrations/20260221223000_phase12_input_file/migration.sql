-- AlterTable
ALTER TABLE "Order" ADD COLUMN "inputFileId" TEXT;

-- AlterTable
ALTER TABLE "Job" ADD COLUMN "inputFileId" TEXT;

-- CreateTable
CREATE TABLE "InputFile" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "bucket" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InputFile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InputFile_tenantId_sha256_key" ON "InputFile"("tenantId", "sha256");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_inputFileId_fkey" FOREIGN KEY ("inputFileId") REFERENCES "InputFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_inputFileId_fkey" FOREIGN KEY ("inputFileId") REFERENCES "InputFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InputFile" ADD CONSTRAINT "InputFile_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
