# کارت ۱۹ — نتایج اجرا

**وضعیت: done.**
**Commits:** `c05ce99e` (پنج مورد اصلی) · `3be431cf` (تصحیح state ریالی)

## پرونده‌ها

- `apps/bazaar/app/(protected)/sponsors/components/agreement-form-sheet.tsx`:
  - state: `ceilingPerPerson` (string) → `ceilingRial` (50_000_000 ریال)
    - تصحیح بگ: state اکنون ریالی نگه‌دارد، نه display-unit string (۵۰M display-unit تومان نبود = ۵۰۰M ریال)
  - input `value={moneyInputValue(ceilingRial)}` برای نمایش صحیح تومان/ریال
  - onChange `parseMoneyInput(e.target.value) ?? 0` برای parsing display-unit
  - canSubmit: `ceilingRial > 0` نه string empty check
  - step: `display.unit === 'TOMAN' ? 100000 : 1000000` (هر دو = ۱M ریال)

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
