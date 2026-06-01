-- AlterTable: Installment - Add payment flexibility fields
ALTER TABLE "Installment" ADD COLUMN IF NOT EXISTS "carryOverAmount" DECIMAL(15,0) NOT NULL DEFAULT 0;
ALTER TABLE "Installment" ADD COLUMN IF NOT EXISTS "paymentHistory" JSONB;

-- CreateIndex: carryOverAmount for filtering
CREATE INDEX IF NOT EXISTS "Installment_carryOverAmount_idx" ON "Installment"("carryOverAmount");
