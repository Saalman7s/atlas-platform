# بازار — فهرست مستندات

سامانهٔ فروش/POS چندمستأجری. اپ: `apps/bazaar`.

## 📖 شروع سریع

- **این چیست و چرا؟** → [`README.md`](./README.md)
- **الان کجاییم و کار بعدی چیست؟** → [`ROADMAP.md`](./ROADMAP.md)
- **تصمیمات معماری و تله‌های عملیاتی** → [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md)
- **استقرار روی سرور تعاونی** → [`deployment/ONPREM.md`](./deployment/ONPREM.md)

## 📁 ساختار

| مسیر | محتوا |
|---|---|
| [`ROADMAP.md`](./ROADMAP.md) | وضعیت هر فاز — **منبع حقیقت** |
| [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md) | تصمیمات تثبیت‌شده، مدل دادهٔ پایه، سه تلهٔ عملیاتی |
| [`features/barcodes-and-import.md`](./features/barcodes-and-import.md) | فاز ۲ — انواع بارکد، صفحهٔ بارکدزنی، import فاکتور PDF، SKU |
| [`features/sales-pricing-and-sponsor.md`](./features/sales-pricing-and-sponsor.md) | فاز ۳ — قیمت فروش، تقسیم پرداخت با شرکت پشتیبان |
| [`features/suppliers-and-settlement.md`](./features/suppliers-and-settlement.md) | فاز ۴ — تأمین‌کنندگان، دسته‌بندی، تسویه |
| [`features/returns.md`](./features/returns.md) | فاز ۵ — مرجوعی و ابطال فاکتور |
| [`features/payments-and-shift.md`](./features/payments-and-shift.md) | فاز ۷ — روش‌های پرداخت، صندوق و شیفت |
| [`features/inventory.md`](./features/inventory.md) | فاز ۱۰ — انبار و انبارداری |
| [`features/hypermarket-kalapix-lookup.md`](./features/hypermarket-kalapix-lookup.md) | فاز ۱۴ — ثبت سریع کالای هایپرمارکت از کالاپیکس |
| [`features/users-and-permissions.md`](./features/users-and-permissions.md) | فاز ۶ — مدیریت کاربر و دسترسی |
| [`features/dashboard-and-reports.md`](./features/dashboard-and-reports.md) | فاز ۹ — داشبورد و گزارش فروش، سود ناخالص |
| [`features/card-reader.md`](./features/card-reader.md) | فاز ۱۱ — کارتخوان شبکه‌ای |
| [`features/receipt-printing.md`](./features/receipt-printing.md) | فاز ۱۲ — چاپ فیش (نسخهٔ اولیه، بدون کارتخوان) |
| [`features/metronic-frontend.md`](./features/metronic-frontend.md) | فاز ۱۶ — بازسازی فرانت طبق Metronic. **بخش ۰ = وضعیت و نقطهٔ ادامه؛ از همان‌جا شروع کن** |
| [`deployment/ONPREM.md`](./deployment/ONPREM.md) | استقرار on-premise |
| [`notes/pdf-glyph-decoding.md`](./notes/pdf-glyph-decoding.md) | جدول رمزگشایی PDF فروشنده — دانش سخت‌به‌دست‌آمده |
| [`file-samples/`](./file-samples/) | فاکتورهای نمونهٔ عمده‌فروش |

## ⚠️ پیش از هر کاری

- **تله‌های عملیاتی** در `PROJECT_CONTEXT.md` — `NEXTAUTH_URL`، `pnpm install` روی هاست،
  و محدودیت دوربین روی HTTP.
- **تلهٔ هم‌زمانی** که سه بار در این پروژه رخ داده (شماره‌گذاری فاکتور، تولید SKU،
  سقف شرکت پشتیبان): «بیشینه + ۱» زیر بار هم‌زمان می‌شکند و تلاش مجدد کافی نیست.
  الگوی تثبیت‌شده `pg_advisory_xact_lock` در `apps/bazaar/app/api/invoices/route.ts`.
- نسخهٔ **پروداکشن روی سرور تعاونی زنده است**. کار و تست روی dev.
