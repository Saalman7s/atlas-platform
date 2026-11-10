# HANDOFF — ETB-M20: نمودار رشد ترازنامه‌ی ۳ سال در داشبورد اعتبار (۱۴۰۵/۰۸/۱۹)

> فقط dev. **production دست نخورد** (deploy فقط با تأیید سعید). push نشد. اعداد مالی عمداً در git نیست.

## انجام شد
| کار | وضع |
|---|---|
| استخراج | `apps/etebar/scripts/import-balance-sheet.ts` (xlsx از وابستگی موجود `@atlas/excel-import`)؛ برچسب ردیف‌ها و تراز جمع‌ها را می‌سنجد. سال‌ها ۱۴۰۲/۱۴۰۳/۱۴۰۴ = شیت‌های «تراز 1402»، «تراز1403 »، «تراز 1404» (شیت ۱۴۰۵ در فایل نیست). دارایی = بدهی + حقوق مالکانه در هر سه سال برقرار است |
| داده | `SystemSetting` کلید `finance.balanceSheetGrowth` (dev نوشته شد). JSON و SQL ی upsert بیرون از مخزن: `~/داده/etebar/balance-sheet-growth-1402-1404.{json,sql}`. راه به‌روزرسانی: [`BALANCE_SHEET_GROWTH.md`](./BALANCE_SHEET_GROWTH.md) |
| کارت | `overview/_components/balance-sheet-growth-card.tsx` (apexcharts موجود) جای «نمودار تراز مالی — به‌زودی» در `/dashboard/overview`؛ فقط `FINANCE_ADMIN_ROLES` (SUPER_ADMIN/ADMIN)؛ دیگران همان پوشش به‌زودی. API `GET /api/finance/balance-sheet-growth` ⇒ 401/403 |
| کامیت‌ها | `103d1db1` `30b7a249` `37f16e62` (prisma بیرون از bundle کلاینت + `server-only`) `06091276` `0ee7ca47` |
| تست | tsc/eslint سبز؛ مرورگر dev (ADMIN، پرسنل، بی کوکی؛ روشن/تیره؛ 1280/390) سبز پس از رفع ۵۰۰ |

## باز
1. **deploy ی production — منتظر تأیید سعید.** روال ETB-M19: build روی dev ⇒ `docker save | ssh tav docker load`، بکاپ dump، تگ rollback، up فقط etebar، سپس اجرای SQL ی upsert با psql روی `etebar_db` (migration ندارد).
2. روند داده در این سه سال برای جمع دارایی و موجودی نقد کاهشی است؛ کارت درصدها را صادقانه (قرمز) نشان می‌دهد. اگر سعید «حس رشد» با سال‌ها یا شاخص دیگری می‌خواهد (مثلاً حقوق مالکانه، یا شیت «منهای 400»)، فقط آرگومان‌های اسکریپت/سری‌ها عوض می‌شود.
3. ستون «ابتدای دوره» در شیت‌ها خالی است (جز یک سلول کپی‌شده در ۱۴۰۴)؛ ارقام ۱۴۰۴ برچسب «ارزش تقریبی» دارند.
