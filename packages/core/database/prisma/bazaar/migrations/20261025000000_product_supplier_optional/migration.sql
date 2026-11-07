-- ۰۴ ۱۴۰۵/۰۸/۱۰ (BZR-M27، کارت ۲۴): «کادر تأمین‌کننده، دکمهٔ تأمین‌کننده جدید و لینک
-- مدیریت تأمین‌کننده از فرم ایجاد و ویرایش کالا حذف شود» — تأمین‌کنندهٔ کالا اختیاری
-- می‌شود. spec: docs/bazaar/tasks/phase-19/cards/24.md.
--
-- فقط ستون `supplierId` روی `Product` را nullable می‌کند؛ هیچ مدل دیگری (InvoiceItem،
-- PurchaseInvoiceItem، ExpenseDoc، ...) دست نمی‌خورد. ایندکس موجود
-- `Product_organizationId_supplierId_idx` دست‌نخورده می‌ماند — روی ستون nullable هم کار
-- می‌کند.

ALTER TABLE "Product" ALTER COLUMN "supplierId" DROP NOT NULL;
