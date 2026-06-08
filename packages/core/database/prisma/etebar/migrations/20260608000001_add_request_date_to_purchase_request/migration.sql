-- AlterTable: PurchaseRequest - Add requestDate field
-- مدیرها می‌توانند تاریخ درخواست را در گذشته یا آینده انتخاب کنند
ALTER TABLE "PurchaseRequest" ADD COLUMN IF NOT EXISTS "requestDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex: requestDate for filtering and sorting
CREATE INDEX IF NOT EXISTS "PurchaseRequest_requestDate_idx" ON "PurchaseRequest"("requestDate");
