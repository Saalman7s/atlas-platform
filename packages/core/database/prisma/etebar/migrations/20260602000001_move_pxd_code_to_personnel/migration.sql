-- AlterTable: Personnel - Add pxdCode
-- کد PXD پرسنل که توسط امور مالی تعیین می‌شود (مثل 644 یا 600)
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "pxdCode" TEXT;

-- AlterTable: Installment - Remove pxdCode
-- این فیلد به Personnel منتقل شده است
ALTER TABLE "Installment" DROP COLUMN IF EXISTS "pxdCode";

-- CreateIndex: Personnel - pxdCode index for faster lookups
CREATE INDEX IF NOT EXISTS "Personnel_pxdCode_idx" ON "Personnel"("pxdCode");
