# کارت ۱۳ — نتایج اجرا

**وضعیت: done با انحراف — فقط نیمهٔ کد. NQ-4 هنوز `ج` است و PMO تأیید نکرده، پس schema و
migration دست‌نخورده ماندند.**

## فایل‌ها (کد)

- `apps/bazaar/lib/payment/card-reader/types.ts` — `toDeviceAmount`/`fromDeviceAmount` حذف،
  `amountUnit` از `CardReaderConfig` حذف، `CardPaymentRequest.amountToman` → `amountRial`،
  و یک کامنت جایگزین که ۰۴/تاریخ/OQ-11 را نام می‌برد و می‌گوید هر ×۱۰/÷۱۰ در این درخت از
  این به بعد باگ است.
- `apps/bazaar/lib/payment/card-reader/drivers.ts` — `toDeviceAmount(req.amountToman, config.amountUnit)`
  → `Math.max(0, Math.round(req.amountRial))` (کلمپ/گرد‌کردن دقیقاً همان‌جا که مبلغ به دستگاه
  می‌رود)؛ `currency: config.amountUnit` → `currency: 'RIAL'`؛ `fromDeviceAmount(...)` در
  `parseHttpResponse` → `Math.max(0, Math.round(deviceAmount))` با کلید `amountRial` به‌جای
  `amountToman`؛ `mockDriver` هم `req.amountRial % 100` شد.
- `apps/bazaar/lib/payment/card-reader/card-reader.test.ts` — ۵ تست تبدیل واحد حذف شدند،
  همهٔ `amountToman` → `amountRial`، و یک تست تازه اضافه شد (پایین‌تر).
- `apps/bazaar/app/api/invoices/[id]/card-payment/route.ts` — `amountUnit: terminal.amountUnit`
  حذف؛ فیلد ارسالی `amountToman` → `amountRial` (مقدار هنوز `invoice.customerAmount`، که از
  کارت ۰۱b به ریال نگاشت شده — تأیید شد، تبدیل تازه‌ای لازم نبود).
- `apps/bazaar/app/api/card-reader-terminals/route.ts` و `[id]/route.ts` — `amountUnit` از
  `TERMINAL_SELECT` و از هر دو zod schema حذف شد.
- `apps/bazaar/app/(protected)/settings/components/card-reader-terminals.tsx` — فیلد
  `amountUnit` از `FormState`، `EMPTY_FORM`، `toPayload`، نگاشت ویرایش، چیپ خلاصه
  («ریالی/تومانی» — جایگزین با هیچ، نه یک برچسب ثابت) و کنترل `<select>` حذف شدند؛ پاراگراف
  هشدار «واحد پول را اشتباه نگذارید…» هم حذف شد (دیگر چیزی برای اشتباه گذاشتن نیست).
- `apps/bazaar/app/(protected)/pos/hooks/use-card-payment.ts` — `amountUnit` از interface
  `CardReaderTerminal` حذف. تنها تغییر در این فایل؛ چیز دیگری در آن به مبلغ کارتخوان اشاره
  نمی‌کرد (نه `amountToman`، نه فیلد درخواستی مشابه) — چیزی برای تغییر نام نبود.

**Commit:** `c0a92e5` (`git add` فقط فایل‌های بالا)

## NQ-4 — چرا schema/migration دست‌نخورده ماندند

`docs/bazaar/tasks/rial/PACK.md:225` ثبت می‌کند: «NQ-4 = ج — حذف ستون
`CardReaderTerminal.amountUnit` و enum `MoneyUnit` فقط پس از این‌که PMO با یک کوئری روی سه
نصب تأیید کند هیچ ترمینال `TOMAN` نیست.» هنوز چنین تأییدی در PACK.md ثبت نشده. طبق خود کارت
(«اگر هنوز باز است، کامیت را نیمهٔ کد کن و schema و migration را دست‌نخورده بگذار؛
`amountUnit` فقط خوانده نمی‌شود، که چیزی را نمی‌شکند»)، این دقیقاً همان کاری است که این سشن
کرد:

- `packages/core/database/prisma/bazaar/schema.prisma` و `apps/bazaar/prisma/schema.prisma`
  **دست‌نخورده‌اند** — `grep -n MoneyUnit` روی هر دو هنوز نشان می‌دهد
  (`enum MoneyUnit` در خط ۷۸، `amountUnit MoneyUnit @default(RIAL)` در خط ۳۰۳)، و `diff`
  بین دو فایل چیزی چاپ نمی‌کند (byte-identical، همان‌طور که از قبل بود).
- هیچ migration جدیدی روی دیسک ساخته نشد؛ `ls packages/core/database/prisma/bazaar/migrations/`
  هنوز به `20261101000100_rial_convert_amounts` ختم می‌شود.
- کد سمت اپ دیگر این ستون را نمی‌خواند یا نمی‌نویسد (بالا) — یعنی اگر PMO بعداً تأیید کند،
  حذف ستون هیچ کد زنده‌ای را نمی‌شکند؛ و اگر تأیید نکند یا نتیجه‌اش «ج» بماند، برنامه همین
  امروز هم کار می‌کند چون دیگر به این ستون وابسته نیست.

### DROP — منتظر تأیید PMO

آماده برای اجرا، فقط پس از تأیید PMO که هیچ ترمینال `TOMAN` در سه نصب نیست. مسیر migration
پیشنهادی (باید بعد از `20261101000100` بیاید؛ با `ls` قبل از ساخت پوشه تأیید شود):

`packages/core/database/prisma/bazaar/migrations/20261101000200_drop_card_reader_amount_unit/migration.sql`

```sql
-- CardReaderTerminal.amountUnit و enum MoneyUnit — فقط پس از تأیید PMO (NQ-4 = ج) اجرا شود.
-- OQ-11 = ب: دستگاه کارتخوان همیشه ریال می‌گیرد؛ کد اپ از ۱۴۰۵/۰۸/۱۰ دیگر این ستون را
-- نمی‌خواند یا نمی‌نویسد (کارت ۱۳).
ALTER TABLE "CardReaderTerminal" DROP COLUMN "amountUnit";
DROP TYPE "MoneyUnit";

-- down (برگشت دستی در صورت نیاز):
-- CREATE TYPE "MoneyUnit" AS ENUM ('RIAL', 'TOMAN');
-- ALTER TABLE "CardReaderTerminal" ADD COLUMN "amountUnit" "MoneyUnit" NOT NULL DEFAULT 'RIAL';
```

هم‌زمان با اعمال این migration، دو خط زیر هم باید از هر دو schema حذف شوند (همین حالا هنوز
سر جایشان‌اند، عمداً):

```prisma
// enum MoneyUnit { RIAL  TOMAN }  — کل بلوک enum، packages/core/database/prisma/bazaar/schema.prisma:78-81
// amountUnit     MoneyUnit        @default(RIAL)  — packages/core/database/prisma/bazaar/schema.prisma:303
```

## تست ۱۲٬۳۴۵ ریال (غیرمضرب ۱۰)

`lib/payment/card-reader/card-reader.test.ts` → `'۱۲٬۳۴۵ ریال (غیرمضرب ۱۰) دست‌نخورده به
بدنهٔ درخواست دستگاه می‌رسد'`. `global.fetch` موک شده، بدنهٔ JSON ارسالی خوانده می‌شود و
`sentAmount` باید دقیقاً `12_345` باشد (بدون ×۱۰). هم‌زمان `parseHttpResponse` روی پاسخ موفق
بررسی می‌شود که `raw.amountRial` هم همان `12_345` را برمی‌گرداند — یعنی نه رفت و نه برگشت
هیچ تبدیلی اعمال نمی‌کند.

## Acceptance

```
cd apps/bazaar && npx vitest run lib/payment
  → Test Files 1 passed (1) / Tests 11 passed (11)

cd apps/bazaar && npx tsc --noEmit
  → تنها خطای باقی: lib/sponsor/import-roster.ts:21 (پایه‌ای، بی‌ربط به این کارت)

grep -rn "amountToman\|amountUnit\|MoneyUnit\|تومان" lib/payment app/api/card-reader-terminals \
  "app/(protected)/settings/components/card-reader-terminals.tsx" \
  "app/(protected)/pos/hooks/use-card-payment.ts" app/api/invoices/\[id\]/card-payment
  → ۰ نتیجه

grep -rnE '\* ?10|/ ?10' lib/payment
  → یک نتیجه، کاذب: drivers.ts:87 `Math.max(5, config.timeoutSeconds) * 1000` — تبدیل
    ثانیه به میلی‌ثانیهٔ timeout است، نه تبدیل پول؛ از پیش از این کارت در فایل بود.
    هیچ محل دیگری در lib/payment مبلغ را ×۱۰ یا ÷۱۰ نمی‌کند.

grep -n "MoneyUnit" packages/core/database/prisma/bazaar/schema.prisma apps/bazaar/prisma/schema.prisma
  → NQ-4 باز است؛ طبق انتظار، هر دو هنوز MoneyUnit را دارند (خط ۷۸ و ۳۰۳)

diff packages/core/database/prisma/bazaar/schema.prisma apps/bazaar/prisma/schema.prisma
  → چیزی چاپ نشد (byte-identical)
```

## تأیید POST/PATCH با amountUnit قدیمی

`terminalCreateSchema`/`terminalUpdateSchema` در `app/api/card-reader-terminals/route.ts` و
`[id]/route.ts` با `z.object({...})` ساخته شده‌اند — حالت پیش‌فرض zod `strip` است (نه
`strict`/`passthrough`)، پس یک بدنهٔ `POST`/`PATCH` که هنوز `amountUnit` دارد، آن کلید را
بی‌صدا از دست می‌دهد و رد زدن تأیید (۴۲۲) یا خطای سرور (۵۰۰) نمی‌گیرد — رکورد با مقدار
پیش‌فرض/قبلی ستون (که هنوز در دیتابیس هست) ساخته/به‌روزرسانی می‌شود.

## یک خط برای سشن کارت ۰۵

در `pos/**`، غیر از دو فایلی که کارت ۱۳ همین الان لمس کرد (`use-card-payment.ts` —
`amountUnit` حذف شد؛ و `settings/components/card-reader-terminals.tsx` که در `pos/**` نیست)،
هیچ فایل دیگری در `pos/**` به `amountToman`/`amountUnit`/`amountRial` اشاره نمی‌کند —
`card-reader-panel.tsx` و `payment-dialog.tsx` فقط یک prop عمومی به اسم `amount` دارند
(بدون پیشوند واحد)، چیزی برای این کارت باقی نگذاشته.
