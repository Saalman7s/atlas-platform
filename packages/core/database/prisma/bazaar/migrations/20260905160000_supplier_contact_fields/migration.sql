-- افزودن فیلدهای تماس به Supplier — صفحهٔ مدیریت تأمین‌کننده (/suppliers).
-- تا امروز Supplier فقط name/isActive داشت و تنها راه ساختش کشوی «ساختن درجا»ی فرم
-- محصول بود؛ نه ویرایش داشت نه فهرست کامل. مستأجر «آوین» تازه راه افتاده و هنوز
-- دادهٔ واقعی وارد نشده — ارزان‌ترین زمان برای این تغییر.
--
-- همه اختیاری‌اند تا هیچ ردیف موجودی نشکند. bankAccount دادهٔ مالی است — فقط از
-- مسیرهای requireAdmin (صفحهٔ /suppliers و API آن) قابل‌دیدن/ویرایش است.
ALTER TABLE "Supplier" ADD COLUMN IF NOT EXISTS "phone" TEXT;
ALTER TABLE "Supplier" ADD COLUMN IF NOT EXISTS "address" TEXT;
ALTER TABLE "Supplier" ADD COLUMN IF NOT EXISTS "bankAccount" TEXT;
ALTER TABLE "Supplier" ADD COLUMN IF NOT EXISTS "contactPerson" TEXT;
ALTER TABLE "Supplier" ADD COLUMN IF NOT EXISTS "note" TEXT;
