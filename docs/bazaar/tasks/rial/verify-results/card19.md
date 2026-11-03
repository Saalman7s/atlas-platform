# کارت ۱۹ — نتایج اجرا

**وضعیت: done.**
**Commit:** `c05ce99e`

## پرونده‌ها

- `apps/bazaar/app/(protected)/sponsors/components/agreement-form-sheet.tsx`:
  - Line 20: default `'5000000'` → `'50000000'` (۵۰ میلیون ریال)
  - Line 58: `step={100000}` → `step={1000000}` (×۱۰)
  - تنها یک step= روی فیلد مبلغ در این فایل بود

- `apps/bazaar/lib/store-settings.ts`:
  - Lines 51–54: تصحیح کامنت doc که غلط می‌گفت سطح‌های تومان server-rendered‌اند
  - اکنون می‌گوید کامپوننت‌ها `'use client'` و از `useStoreSettings()` می‌خوانند

- `packages/core/database/prisma/bazaar/schema.prisma` + `apps/bazaar/prisma/schema.prisma` (دو کپی یکسان):
  - Line 620: `ImportBatch.currency` comment — «پیش از تبدیل به تومان» → «پیش از تبدیل به ریال»
  - Lines 256–257: `Organization.cashRoundingStep` comment — تومان → ریال (و ۱۰۰۰ تومان → ۱۰٬۰۰۰ ریال)
  - Lines 2254–2256: `JournalEntry` header comment — تاریخ و بروز رسانی؛ «Int // تومان» → تاریخچهٔ ریال‌تبدیلی

## Acceptance

```bash
cd apps/bazaar && npx tsc --noEmit
  → فقط lib/sponsor/import-roster.ts(21) — خطای پیشینی مجاز
```

diff schema files:
- `git diff packages/core/database/prisma/bazaar/schema.prisma` → فقط خط‌های کامنت
- `git diff apps/bazaar/prisma/schema.prisma` → دقیقاً همان خط‌های کامنت
- `diff packages/core/database/prisma/bazaar/schema.prisma apps/bazaar/prisma/schema.prisma` → empty (یکسان)

## بهبودها

ایچ بهبوری بیرون از آنچه کارت خواست انجام نشد — تمام پنج مورد دقیقاً طبق کارت.

## Needed outside my paths

— نه
