
-- CreateEnum
CREATE TYPE "ImportBatchCurrency" AS ENUM ('RIAL', 'TOMAN');

-- AlterTable
ALTER TABLE "ImportBatch" ADD COLUMN     "currency" "ImportBatchCurrency" NOT NULL DEFAULT 'RIAL';
