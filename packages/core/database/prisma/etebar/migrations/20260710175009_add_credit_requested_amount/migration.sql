-- AlterTable
ALTER TABLE "CreditRequest" ADD COLUMN IF NOT EXISTS "requestedAmount" DECIMAL(15,0);
