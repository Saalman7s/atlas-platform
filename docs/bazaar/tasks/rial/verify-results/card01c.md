# کارت ۰۱c — نتایج اجرا

**وضعیت: done.**
**Commits:** `72a4536e` (گام ۱ — تایپ کلاینت تراکنش) · `730606bc` (گام ۲ — جمع‌های تجمعی و `$queryRaw`) · `f08a58fd` (این سند)

## گام ۱ (`72a4536e`) — ۳۱ `Prisma.TransactionClient` + ۲ `: PrismaClient`

۳۰ فایل با `type Tx = Prisma.TransactionClient` یا پارامتر درون‌خطی به
`import type { Tx } from '@/lib/db'` تبدیل شدند (نام محلی `Tx` همه‌جا حفظ شد).
`lib/periods/close-period.ts`/`reopen-period.ts`: `db: PrismaClient` → `db: Db`.

**دو انحراف/بهبود پیدا شده با survey، هر دو داخل مسیرهای خودم:**

1. **باگ در دنی‌لیست `Tx` کارت ۰۱b** — `Omit<Db, '$connect'|'$disconnect'|'$on'|'$transaction'|'$extends'|'$use'>`
   اشتباهاً `$transaction` را هم حذف کرده بود. دنی‌لیست واقعی Prisma
   (`ITXClientDenyList`، `@prisma/client/runtime/client.d.ts`) فقط
   `$connect`/`$disconnect`/`$on`/`$use`/`$extends` است — `$transaction` در آن نیست،
   چون Prisma تراکنش‌های تودرتو (savepoint) را از همان `tx` می‌پذیرد.
   `lib/inventory/wastage-expense-category.ts`، `open-discrepancy.ts`،
   `resolve-unrecorded-purchase.ts` هر سه `tx.$transaction((sp) => …)` صدا می‌زنند
   (savepoint عمدی، کامنت بالای هرکدام). تصحیح شد در `lib/db.ts` (فقط حذف یک آیتم از
   Omit، کامنت توضیح گذاشته شد).
2. **تست‌های یکپارچهٔ `lib/**/*.test.ts`** (۱۳ فایل) کلاینت خودشان را با
   `new PrismaClient({ adapter: … })` می‌سازند — نه `db` صادرشدهٔ `lib/db.ts`. با تایپ
   تازهٔ `Tx`/`Db` نه کامپایل می‌شدند نه عدد پولی درست می‌خواندند (در عمل `Decimal`
   خام به تست می‌رسید). `applyMoneyExtension` از `lib/db.ts` صادر شد (تابعی که
   `buildClient()` خودش هم همین را صدا می‌زند) تا هر تست با `applyMoneyExtension(new
   PrismaClient(...))` همان مرز عددی را بگیرد. فهرست ۱۳ فایل: `lib/costing/expense-lines.test.ts`،
   `lib/inventory/apply-stock-move.concurrency.test.ts`، `count-discrepancy.test.ts`،
   `open-discrepancy.test.ts`، `resolve-discrepancy.test.ts`، `resolve-invoice-error.test.ts`،
   `resolve-recipe-fix.test.ts`، `resolve-supplier-freebie.test.ts`،
   `resolve-unrecorded-purchase.test.ts`، `resolve-wastage.test.ts`،
   `lib/periods/close-period.test.ts`، `lib/sponsor/apply-split.concurrency.test.ts`،
   `lib/sponsor/member-whitelist.test.ts`.

همچنین: `app/api/import/pdf/[id]/confirm/route.ts` (`resolvePurchaseUnits` تایپ
`ImportBatchItem` خام را با `Pick<...> & { unitPrice: number }` جایگزین کرد)،
`lib/pricing/compute-sell-price.ts` (`Pick<Product,'price'>` خام → `number | null`)،
`lib/periods/close-period.ts`/`reopen-period.ts` (`ClosePeriodResult`/`ReopenPeriodResult`
دیگر از `Prisma.AccountingPeriodGetPayload` خام مشتق نمی‌شوند؛ از خودِ کوئری واقعی
`tx.accountingPeriod.findUniqueOrThrow(...)` با `Awaited<ReturnType<...>>` — نتیجه‌اش
حذف تکرار کوئری هم بود، نه فقط تایپ).

## گام ۲ (`730606bc`) — ۱۹ فایل `_sum`/aggregate + ۲ `$queryRaw`

همهٔ ۱۹ فایل جدول کارت + `app/api/shifts/[id]/route.ts` (مورد مشابه `groupBy._sum`
که بدون تبدیل، `Decimal` را بی‌صدا به‌صورت رشته JSON می‌کرد — هیچ خطای `tsc` نداشت،
فقط با survey پیدا شد) اصلاح شدند: `agg._sum.x ?? 0` → `sumRial(agg._sum.x)`.

**دو سایت `$queryRaw`** (`app/api/payments-out/route.ts:158`،
`app/api/payments-out/[id]/route.ts:112`): ردیف حالا `{ total: Prisma.Decimal, … }`
تایپ می‌شود (نه `number` دروغ)، `toRial(row.total)` همان لحظهٔ خوانش، قبل از هر
مقایسه/محاسبه.

**`_min`/`_max` روی ستون پولی:** پیدا نشد — همهٔ ۱۹ فایل فقط `_sum`/`aggregate`/`groupBy`
داشتند.

**`reopen-period.ts` بکاپ/هش:** تغییری در منطق یا داده ندادم — فقط تایپ پارامتر
(`db: PrismaClient` → `db: Db`) عوض شد. مقدار واقعی `tx` که از قبل (کارت ۰۱b) به
`canonicalizeForBackup`/`sha256Hex` می‌رسد دست‌نخورده ماند؛ `lib/periods/reopen-period.test.ts`
این توابع خالص را بدون DB تست می‌کند و هیچ تغییری در آن تست لازم نشد — هش byte-identical
است چون هیچ خط اجراشونده‌ای در مسیر بکاپ عوض نشد.

## tsc — ۱۴۶ → ۸

۸ خطای باقی (هدف کارت «۱ خطا» بود؛ طبق PACK.md «اگر tsc به app/api/journal-entries/**
اشاره کرد، توقف و گزارش، نه ویرایش» — این ۷ خطا **عیناً همان ۷ خطای baseline** هستند
(مقایسهٔ متن خطا به خطا، بدون تفاوت)، از مسیری خارج از این کارت:
`generateEntryNumber(tx: Tx)` در `app/api/journal-entries/shared.ts` با
`type Tx = Prisma.TransactionClient` محلی (خام) تایپ شده و routeهای همان پوشه `tx`
گسترده‌شده را به آن پاس می‌دهند. اصلاحش دقیقاً همان الگوی گام ۱ است ولی
`app/api/journal-entries/**` و `lib/accounting/**` به‌صراحت خارج از این فاز است
(BigInt از قبل ریالی). **توقف کردم، ویرایش نکردم — گزارش همین است.**

باقی: `lib/sponsor/import-roster.ts(21)` — خطای پیشینی مجاز (`@atlas/excel-import`).

## eslint و vitest (تکمیل شد)

`cd apps/bazaar && npx eslint <۵۴ فایل تغییریافته>` → پاک، صفر هشدار/خطا (فایل‌های
`[id]` را به‌خاطر محدودیت sandbox این‌جا با لینت پوشهٔ والدشان پوشش دادم —
`app/api/import/pdf`، `app/api/payments-out`، `app/api/purchase-invoices`،
`app/api/shifts`، `app/api/stakeholders`، `app/api/assets`).

`BAZAAR_DATABASE_URL=postgresql://atlas:atlas@localhost:15432/bazaar_rial_verify
npx vitest run lib`:
```
Test Files  2 failed | 62 passed (64)
     Tests  570 passed (570)
```
۲ سوییت شکست‌خورده (`lib/accounting/account-code.test.ts`،
`lib/accounting/default-coding/default-coding.test.ts`) هیچ تستی اجرا نکردند —
خطای resolve ماژول `@atlas/persian-text` (پکیج `dist/` ندارد، بیلد نشده) پیش از رسیدن
به هر `it()`. این دو فایل زیر `lib/accounting/**` اند — صراحتاً خارج از این فاز
(PACK.md §«۲») و هیچ ربطی به Decimal/ریال ندارند؛ قبل از هر ویرایش من هم بیلد نبودند.
**۵۷۰ از ۵۷۰ تست واقعاً اجراشده سبز است، صفر شکست.**

## فهرست کامل فایل‌های تغییریافته (۵۴، بدون pnpm-lock.yaml)
`git diff --stat 0e1003e0..730606bc -- apps/bazaar`
