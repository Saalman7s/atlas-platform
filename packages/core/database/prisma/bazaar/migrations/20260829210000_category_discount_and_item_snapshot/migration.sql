
-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "discountPercent" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "InvoiceItem" ADD COLUMN     "discountAmount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "SponsorAgreement" DROP COLUMN "discountPercent";

-- Backfill (پیوست ۱ بند ۱-۲): تخفیف فروشگاهی ۲۰٪ روی دستهٔ لوازم‌التحریر می‌نشیند، نه روی
-- طرح شرکت پشتیبان. فقط این دسته در تاکسونومی فعلی است — بقیه در ۰ پیش‌فرض می‌مانند.
-- InvoiceItem.discountAmount فاکتورهای قدیمی روی ۰ می‌ماند (بند نامه: «فاکتورهای قبلی
-- discountAmount ندارند») — تحت قاعدهٔ نامعتبرشدهٔ قبلی ثبت شده‌اند و قابل بازسازی دقیق نیستند.
UPDATE "Category" SET "discountPercent" = 20 WHERE "name" = 'لوازم‌التحریر';
