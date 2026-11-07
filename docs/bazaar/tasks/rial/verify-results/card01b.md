# کارت ۰۱b — نتایج اجرا

**وضعیت: done.**
**Commit:** `8934e25f`

## گام صفر — اسپایک (Payment.amount تنها)

قبل از نوشتن ۹۱ فیلد دیگر، `$extends` فقط روی `Payment.amount` اعمال و سه ادعا اثبات شد:

1. `npx tsc --noEmit 2>&1 | grep -i "payment.*amount"` → هیچ خطایی که **خودِ** تایپ
   `Payment.amount` را مشکل‌دار کند دیده نشد (خطاهای باقی‌مانده همه مال ۹۱ فیلد دیگر که
   هنوز Decimal بودند، یا ناسازگاری ساختاری `Prisma.TransactionClient` — دسته‌ای که
   دقیقاً «۳۴ annotation» بخش D پیش‌بینی کرده بود).
2. تست vitest موقت (بعداً حذف شد) با یک DB واقعی (`bazaar_rial_verify`) ثابت کرد:
   - `(a)` `payment.amount` انتخاب‌شده `typeof 'number'` است.
   - `(b)` `JSON.stringify({ amount: payment.amount })` → `'{"amount":12345}'` — نه
     `{"amount":"123"}` و نه `{}`.
   - `(c)` `db.payment.create({ data: { amount: 12345 } })` کامپایل و روی DB نوشت.
   fixture rows (Organization/User/Invoice/Payment ساختگی) در `afterAll` حذف شدند —
   `bazaar_rial_verify` بعد از اسپایک دوباره خالی است (verified با `psql count(*)`).

**نتیجه: سه ادعا هر سه درست بودند. ادامه با مکانیزم `$extends` تک‌مرحله‌ای.**

## پرونده‌ها

- `apps/bazaar/lib/money/decimal.ts` (جدید) — `MAX_SAFE_RIAL`، `toRial`، `toRialOrNull`،
  `sumRial`.
- `apps/bazaar/lib/money/decimal.test.ts` (جدید) — ۱۱ تست، همه سناریوهای حداقلی کارت
  به‌اضافه throw نکردن دقیقاً روی خودِ سقف.
- `apps/bazaar/lib/db.ts` — یک `result` extension، ۹۲ فیلد، گروه‌بندی به‌ازای مدل به
  ترتیب `schema.prisma` (۳۰ مدل، همان فهرست card01.md). `Db`/`Tx` export شدند.

## شمارش ۹۲

```
grep -c "needs:" apps/bazaar/lib/db.ts   → 92
```
به‌صورت برنامه‌ای از `schema.prisma` استخراج و با §Inventory A و card01.md تطبیق داده
شد — هر ۳۰ مدل، هر فیلد، nullability درست (`toRialOrNull` برای nullableها: `Category`
۳ فیلد، `Product` ۳ فیلد، `Shift.countedCash/expectedCash/difference`، `StockMove.unitCost`،
`InventoryValuationLine.unitCost`).

🔴 `JournalLine.exchangeRate/foreignAmount` و `JournalEntry.totalDebit/totalCredit` /
`JournalLine.debit/credit` در فهرست نیستند — کامنت در `db.ts` دلیلش را ثبت می‌کند.
`app/api/journal-entries/shared.ts` دست نخورد.

## Acceptance

```
cd apps/bazaar && npx vitest run lib/money
  → Test Files 2 passed (2) · Tests 22 passed (22)   (۱۱ جدید + ۱۱ موجود allocate.test.ts)

cd apps/bazaar && npx tsc --noEmit 2>&1 | grep -c "Decimal"
  → 350 (رشته‌محور؛ توضیح پایین)

cd apps/bazaar && npx eslint lib/db.ts lib/money/decimal.ts lib/money/decimal.test.ts
  → پاک، exit 0

grep -c "needs:" lib/db.ts
  → 92
```

## شمارش خطای tsc، قبل/بعد — و چرا عدد خام گمراه‌کننده است

- **قبل از این کارت** (یعنی بعد از کارت ۰۱، پیش از هر ویرایش ۰۱b — با `db.ts` اصلی و
  بدون هیچ `$extends`ی، آزموده با جایگزینی موقت و بازگردانی فوری، بدون git):
  `npx tsc --noEmit` → **۱۵۵ خطا** (`error TS` شمارش شد).
- **بعد از این کارت** (۹۲ فیلد کامل): **۱۴۶ خطا**.
- شمارش خام `grep -c "Decimal"` (۲۰۷ قبل → ۳۵۰ بعد) **گمراه‌کننده** است: پیام‌های
  «Excessive stack depth» که `$extends` اضافه می‌کند، کل تایپ گسترده‌شده (شامل کلمهٔ
  `Decimal` چندین‌بار) را در یک خطا چاپ می‌کنند — شمارش رشته‌ای نه شمارش خطا.
- مقایسهٔ محل خطا به خطا (قبل/بعد، `file:line,col`): **۹۴ خطا حذف شد** (دقیقاً جاهایی
  که یک فیلد پولی مستقیماً از `db.<model>` خوانده می‌شد) و **۸۵ خطای تازه** ظاهر شد —
  همه از نوع «`Omit<DynamicClientExtensionThis<...>>` به `TransactionClient`/
  `PrismaClient` قابل‌انتساب نیست» — دقیقاً همان «۳۱ فایل `Prisma.TransactionClient`» +
  «۳ فایل `: PrismaClient`» که §D از پیش گفته بود `$extends` تایپ کلاینت را عوض می‌کند.
  **۶۱ خطا** باقی ماند که نه تازه‌اند نه حذف‌شده — همان سایت‌های `_sum`/`$queryRaw` که
  یک result extension به آن‌ها نمی‌رسد (§D: «۱۹ فایل `_sum`» + «۲ سایت `$queryRaw`»).
- **فهرست ۶۰ فایل باقی‌مانده** (یکی پیش از این کارت هم خطا داشت و به کارت ۰۱b مربوط
  نیست): `app/api/assets/depreciation/route.ts` · `app/api/assets/[id]/dispose/route.ts` ·
  `app/api/assets/route.ts` · `app/api/barcode-assign/local/route.ts` ·
  `app/api/expenses/[id]/route.ts` · `app/api/expenses/route.ts` ·
  `app/api/import/pdf/[id]/confirm/route.ts` · `app/api/import/pdf/parse/route.ts` ·
  `app/api/inventory/count/route.ts` · `app/api/inventory/discrepancies/[id]/resolve/route.ts` ·
  `app/api/inventory/valuation/route.ts` · `app/api/invoices/autosave/route.ts` ·
  `app/api/invoices/[id]/payments/route.ts` · `app/api/invoices/[id]/route.ts` ·
  `app/api/invoices/route.ts` · `app/api/journal-entries/[id]/reverse/route.ts` ·
  `app/api/journal-entries/[id]/route.ts` · `app/api/journal-entries/[id]/status/route.ts` ·
  `app/api/journal-entries/route.ts` · `app/api/payments-out/[id]/route.ts` ·
  `app/api/payments-out/route.ts` · `app/api/periods/[id]/close/route.ts` ·
  `app/api/periods/[id]/preflight/route.ts` · `app/api/periods/[id]/reopen/route.ts` ·
  `app/api/production-orders/[id]/confirm/route.ts` · `app/api/production-orders/[id]/route.ts` ·
  `app/api/production-orders/route.ts` · `app/api/products/hypermarket-quick-add/route.ts` ·
  `app/api/products/route.ts` · `app/api/purchase-invoices/[id]/confirm/route.ts` ·
  `app/api/purchase-invoices/[id]/correct/route.ts` · `app/api/purchase-invoices/[id]/route.ts` ·
  `app/api/purchase-invoices/route.ts` · `app/api/reports/period/route.ts` ·
  `app/api/returns/route.ts` · `app/api/shifts/active/route.ts` ·
  `app/api/sponsors/beneficiary-lookup/route.ts` · `lib/assets/run-depreciation.ts` ·
  `lib/capital/credit-moves.ts` · `lib/costing/expense-lines.ts` (+ `.test.ts`) ·
  `lib/costing/recompute-landed-cost.ts` · `lib/inventory/count-discrepancy.ts` ·
  `lib/inventory/resolve-invoice-error.ts` (+ `.test.ts`) · `lib/inventory/resolve-recipe-fix.ts` ·
  `lib/inventory/resolve-supplier-freebie.ts` (+ `.test.ts`) ·
  `lib/inventory/resolve-wastage.ts` (+ `.test.ts`) · `lib/inventory/write-valuation-snapshot.ts` ·
  `lib/periods/close-period.ts` · `lib/periods/collect-period-inputs.ts` ·
  `lib/periods/reopen-period.ts` · `lib/pricing/compute-sell-price.ts` (+ `.test.ts`) ·
  `lib/pricing/pricing-settings.test.ts` · `lib/production/build-inputs.ts` ·
  `lib/production/recompute-production-cost.ts` · `lib/shift/ensure-open-shift.ts` ·
  `lib/sponsor/apply-split.ts`.
  همهٔ این‌ها یا `_sum`/`$queryRaw` دارند یا پارامتری با `Prisma.TransactionClient`/
  `: PrismaClient` تایپ‌شده — هیچ‌کدام بیرون از حوزه‌ای که §D برای کارت ۰۱c نام‌گذاری
  کرده نیست.
- `lib/sponsor/import-roster.ts(21)` در هر دو فهرست هست — همان خطای پیشینی مجاز
  (`@atlas/excel-import`)، نه مال این فاز.

## انحراف‌ها و بهبودها

- عدد خروجی کارت («شمارش `Decimal`، قبل/بعد») را به‌جای شمارش رشته‌ای خام (که با چاپ
  انواع گسترده‌شدهٔ چندسطری تورم کاذب پیدا می‌کند) با شمارش خطا به‌ازای `file:line,col`
  هم گزارش کردم — عدد خام را هم آورده‌ام (طبق متن کارت)، ولی بدون این توضیح گمراه‌کننده
  بود.
- اسپایک را با fixture واقعی روی خودِ `bazaar_rial_verify` اجرا کردم (نه mock) چون ادعای
  (b)/(c) کارت دقیقاً رفتار JSON/write واقعی را می‌خواست؛ فایل تست موقت بعد از اثبات حذف
  شد (`decimal.test.ts` دائمی، DB لازم ندارد).
