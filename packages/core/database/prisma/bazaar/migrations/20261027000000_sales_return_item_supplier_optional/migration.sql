-- ۰۴ ۱۴۰۵/۰۸/۱۰ (BZR-M27، کارت ۲۴c): «مرجوعی مجاز شود» — مرجوعی قلمی که در لحظهٔ فروش
-- بی‌تأمین‌کننده بوده (InvoiceItem.supplierId null، کارت ۲۴b) هم باید انجام شود؛ قلم
-- برگشتی‌اش هم بی‌تأمین‌کننده می‌ماند و در هیچ تسویهٔ تأمین‌کننده‌ای شمرده نمی‌شود. spec:
-- docs/bazaar/tasks/phase-19/cards/24c.md.
--
-- فقط ستون `supplierId` روی `SalesReturnItem` را nullable می‌کند. مدل دیگری دست نمی‌خورد.

ALTER TABLE "SalesReturnItem" ALTER COLUMN "supplierId" DROP NOT NULL;
