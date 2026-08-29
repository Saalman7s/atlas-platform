
-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "discountPercent" INTEGER;

-- AlterTable
ALTER TABLE "SalesReturnItem" ADD COLUMN     "discountAmount" INTEGER NOT NULL DEFAULT 0;
