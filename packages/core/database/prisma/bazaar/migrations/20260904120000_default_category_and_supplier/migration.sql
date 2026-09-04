-- پیش‌فرض دسته‌بندی/تأمین‌کننده برای فرم «محصول جدید» (افزودهٔ ۱۴۰۵/۰۶/۱۴).
--
-- محرک: دسته‌بندی و تأمین‌کننده در فرم محصول اجباری‌اند و اپراتور هر بار باید از کشو
-- انتخاب کند — برای فروشگاهی که بیشتر کالاهایش از یک دسته/تأمین‌کننده‌اند، ثبت سریع‌تر
-- می‌شود اگر این دو یک بار در تنظیمات مشخص شوند.
--
-- NULL = بدون پیش‌فرض (رفتار قبلی، فرم خالی باز می‌شود).
ALTER TABLE "Organization" ADD COLUMN "defaultCategoryId" TEXT;
ALTER TABLE "Organization" ADD COLUMN "defaultSupplierId" TEXT;

ALTER TABLE "Organization"
  ADD CONSTRAINT "Organization_defaultCategoryId_fkey"
  FOREIGN KEY ("defaultCategoryId") REFERENCES "Category"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Organization"
  ADD CONSTRAINT "Organization_defaultSupplierId_fkey"
  FOREIGN KEY ("defaultSupplierId") REFERENCES "Supplier"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
