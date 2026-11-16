# پایلوت مهاجرت ماژولی — etebar ← «تعاونی گاز»

> **وضعیت: پیش‌نویس — منتظر deploy ی ETB-M24.** قید سعید (۱۴۰۵/۰۸/۲۵): کار روی etebar پس از deploy ی
> ETB-M24 شروع شود. تا آن موقع هیچ کارتی به ETB داده نمی‌شود و ARC در `apps/etebar` و `docs/etebar`
> نمی‌نویسد. ETB-M24 در همان روز گفت «هنوز deploy نشده، چند ساعت دیگر».
> قالب‌ها و نام‌ها: [`../MODULES.md`](../MODULES.md) · نوشته‌ی ARC-M1 · مالک اجرا: مدیر ETB · استقرار: CORE

## ۱. مقصد

```
apps/تعاونی-گاز  — پوسته: تم، دامنه، config/modules، adapterها   (امروز: apps/etebar)
 ├─ @atlas/landing   packages/features/landing   ← app/(landing)/**، config/landing.ts (فقط محتوا می‌ماند)
 ├─ @atlas/shares    packages/features/shares    ← lib/shares، lib/personnel/share-*، lib/utils/shares.ts، UI سهام
 └─ کسر از حقوق: lib/deduction (local) یا @atlas/api-deduction ─HTTP─► services/deduction   ← CreditRequest…Installment، PayrollExport، تسویه‌ها
```

**نام** (سعید ۱۴۰۵/۰۸/۲۵): پوسته به نام پروژه‌ی مشتری، «تعاونی گاز»، خوانده می‌شود. etebar اپی است که به پکیج تجزیه می‌شود و نام محصولی مستقل نمی‌ماند. پوشه و پکیج آن `apps/تعاونی-گاز` است. سرویس compose، ایمیج، DB و env همان `etebar` می‌مانند (MODULES §ج). تغییر نام **پس از موج ۱** انجام می‌شود (تأیید سعید ۱۴۰۵/۰۸/۲۵).

**استقرار:** تعاونی گاز روی **سرور فیزیکی خودش** است (`etebar.tavonigas.ir`). پس نمونه‌ی آن تک‌سازمانه است و هیچ مشتری دیگری tenant آن نمی‌شود (MODULES §الف). سرویس کسر از حقوق هم برای این مشتری یا کنار پوسته روی همان سرور می‌نشیند، یا در حالت `local` می‌ماند.

## ۲. شرط‌های همه‌ی موج‌ها

1. **اپ در هر موج زنده می‌ماند:** پایان هر موج `tsc` سبز + تست مرورگر یک‌باره‌ی همان موج (`impl-tester`، `flow-check.mjs`) روی dev، با همان جریان‌های قبل (لندینگ، خرید سهام، درخواست خرید قسطی، خروجی کسر).
2. **برگشت‌پذیر:** هر کارت یک کامیت مستقل که `git revert` ی تنها برش می‌گرداند. migration فقط **افزایشی** (ستون nullable، جدول تازه)؛ حذف ستون یا جدول در هیچ موج این سند نیست.
3. **deploy مال ETB با تأیید سعید**، پس از هر موج یا چند موج؛ این سند deploy را جلو نمی‌اندازد.
4. هیچ موجی با موج قبلی هم‌پوشانی مسیر ندارد، پس موج‌ها پشت سر هم‌اند ولی کارت‌های داخل یک موج می‌توانند موازی باشند.

## ۳. موج‌ها

| موج | چه | کارت | ریسک | برگشت |
|---|---|---|---|---|
| **۰ — پاک‌سازی** | حذف درخت سرگردان `apps/etebar/apps/`؛ زیبال etebar روی `@aatilis/zibal` | [ETB-01](./cards/ETB-01.md) · [ETB-02](./cards/ETB-02.md) | کم | revert |
| **۱ — لندینگ** | پکیج اول لایه‌ی features: `@atlas/landing` از `app/(landing)` ی etebar؛ بخش‌های ویژه (سهام، نشست) slot می‌شوند | [ETB-03](./cards/ETB-03.md) | کم (لندینگ DB نمی‌خواند) | revert؛ اپ کپی قبلی را در تاریخچه دارد |
| **۱ب — نام «تعاونی گاز»** | `git mv apps/etebar apps/تعاونی-گاز`، نام پکیج `تعاونی-گاز`، و `APP_DIR` جدا از `APP_NAME` در Dockerfile و entrypoint ی dev. سرویس compose، ایمیج، DB و env همان `etebar` می‌مانند. مسیر استقرار روی سرور تعاونی را CORE به‌روز می‌کند | [ETB-03b](./cards/ETB-03b.md) + درخواست CORE | متوسط (مسیرهای استقرار) | `git mv` برعکس |
| **۲ — سهام** | `SharePurchase.organizationId` (افزایشی) ← هسته‌ی `@atlas/shares` (منطق خالص، بی Prisma) | [ETB-04](./cards/ETB-04.md) · [ETB-05](./cards/ETB-05.md) | متوسط (پول زیبال) | revert؛ ستون nullable می‌ماند |
| **۳ — مرز کسر درون etebar** | ماژول `apps/etebar/lib/deduction/` با همان عملیات قرارداد MODULES §د؛ ۴۶ فایلی که امروز مستقیم به جدول‌های کسر دست می‌زنند از آن عبور کنند | [ETB-06](./cards/ETB-06.md) · ETB-07/08 (پس از ۰۶ نوشته می‌شوند) | متوسط | revert؛ رفتار عوض نمی‌شود |
| **۴ — قرارداد HTTP** | `/api/deduction/v1/*` در خود etebar + `ApiKey` و `WebhookOutbox` (جدول تازه) + `packages/api/deduction` | پس از موج ۳ | متوسط | خاموش با env؛ UI ی etebar هنوز درون‌فرایندی |
| **۵ — سرویس جدا** | `services/deduction` + `deduction_db`؛ etebar با `DEDUCTION_MODE=local\|remote` سوییچ می‌کند. برای تعاونی گاز روی سرور خودش و تک‌tenant | **تصمیم سعید پس از بستن موج ۴** (تأیید ۱۴۰۵/۰۸/۲۵) و درخواست CORE (§۵) | بالا (داده‌ی پولی) | `DEDUCTION_MODE=local` |
| **۶ — پوسته** | آنچه در `apps/تعاونی-گاز` مانده با آزمون «صفر منطق» (MODULES §ج) سنجیده می‌شود | پس از ۵ | — | — |

**باقی‌مانده‌ی منطق پس از موج ۵ (تصمیم بعدی ARC):** ثبت پرسنل/عضویت و احراز هویت (`lib/identity`، `IdentityCheck`، `IdentityBatch`)، سود و زیان (`app/api/profit-loss`، `Revenue`)، ترازنامه (`lib/finance`). نامزد: پکیج «عضویت» (پرسنل + احراز) که سهام و کسر هر دو مصرف می‌کنند. تا آن تصمیم این‌ها در etebar می‌مانند و پوسته «نازک» نیست — صریح، نه پنهان.

## ۴. تله‌های سنجیده (برای کارت‌نویس بعدی)

- `apps/etebar/prisma/schema.prisma` **کپی زنده است، نه زباله**: `docker/dev/entrypoint.sh` و `docker/prod/Dockerfile` با آن migrate می‌کنند؛ مرجع ویرایش `packages/core/database/prisma/etebar/schema.prisma` است (اسکریپت‌های core).
- `Share.personnelId` رشته‌ی بی‌رابطه است و `SharePurchase` امروز `organizationId` ندارد.
- سهام امروز **با کسر از حقوق پرداخت نمی‌شود** (`paymentMethod` = `ZIBAL`/`MANUAL_ADMIN`/`DIVIDEND`)؛ پس موج ۲ و ۳ مستقل‌اند.
- `getCreditSummary()` (`lib/utils/credit-calc.ts`) در ۷ فایل صدا زده می‌شود، از جمله پاکت نشست لندینگ (`app/api/session/landing/route.ts`) — مرز موج ۳ از همین تابع می‌گذرد.
- etebar هیچ cron ندارد؛ خروجی کسر را اپراتور از UI می‌زند. سرویس هم در موج ۵ cron لازم ندارد مگر وب‌هوک retry (outbox).
- `packages/features/*` در `pnpm-workspace.yaml` نیست؛ کارت ETB-03 اضافه‌اش می‌کند و `pnpm install` روی میزبان لازم است (نه داخل کانتینر).

## ۵. درخواست استقرار به CORE (برای موج ۵ — هنوز فرستاده نشده)

| نیاز | مقدار پیشنهادی |
|---|---|
| سرویس dev | `deduction` در `docker-compose.dev.yml`، NestJS؛ پورت آزاد را CORE انتخاب کند |
| استقرار تعاونی گاز | روی سرور فیزیکی تعاونی (`etebar-onprem`) کنار پوسته، تک‌tenant؛ نه روی سرور ما |
| DB | `deduction_db` روی همان Postgres ی `db`؛ env `DEDUCTION_DATABASE_URL` |
| دامنه | prod: زیردامنه‌ی داخلی (فقط سرور-به-سرور)؛ تصمیم با سعید |
| راز | `DEDUCTION_WEBHOOK_SECRET` و کلیدهای API به ازای محیط کاری |

این درخواست وقتی موج ۴ بسته شد به کارتابل CORE می‌رود، نه زودتر.

---

## ۶. بعد از پایلوت — طرح کوتاه

### payroll ← «پارس هونام»

payroll **اپ فیش حقوقی** است، نه کسر از حقوق: کسورات را از Excel ی کارفرما می‌خواند و نشان می‌دهد؛ دستور کسر تولید نمی‌کند و `Organization` ندارد (tenant = `PayrollContract`).

1. **فیش حقوقی ⇒ پکیج** `@atlas/payslip` (پیشنهاد نام): `lib/excel-parser.ts`، `lib/payslip.ts`، `lib/excel-exporter.ts` و UI فیش. پوسته‌ی «پارس هونام» همان `apps/payroll` است که با تم و تنظیمات خودش و با نام فارسی پروژه (MODULES §ج) خوانده می‌شود. اگر این مشتری روی سرور خودش باشد، نمونه‌ی آن تک‌سازمانه است.
2. **کپی‌های واگرا** (`lib/{db,sms,sms-config,utils,helpers}.ts` در payroll و etebar) ⇒ کارت حذف کپی روی `@atlas/sms` و هسته.
3. **پل آینده (پیشنهاد):** وقتی سرویس کسر زنده شد، فهرست کسر ماهانه‌ی یک محیط کاری می‌تواند مستقیم ستونی در فیش payroll شود — مصرف‌کننده‌ی دوم واقعی سرویس. بدون درخواست مشتری ساخته نمی‌شود.

### یوزیفای ← onboarding-uzify + aatilis-panel

همان «خطای اول» سعید: دو نیمه‌ی یک محصول. aatilis-panel سرویس هاستینگ است؛ `onboarding-uzify` و `aatilis-panel/app/(public)/landing` هر دو لندینگ همان محصول‌اند.

1. لندینگ هر دو روی `@atlas/landing` (پس از موج ۱ پایلوت = مصرف‌کننده‌ی دوم ⇒ پکیج از `experimental` بیرون می‌آید).
2. پوسته‌ی «یوزیفای» یک اپ است. حالت استقرارش (MODULES §الف) پیش از کارت سنجیده شود. **پیشنهاد:** `aatilis-panel` به سرویس هاستینگ + پکیج تبدیل شود و پوسته‌ی «یوزیفای» (پوشه‌ی `apps/یوزیفای`) آن‌ها را با لندینگ سوار کند. `apps/onboarding-uzify` پس از انتقال بازنشسته می‌شود (الگوی `project_kalapix_retirement`).
3. `AGENTS.md` دیگر `onboarding-uzify` را «مرجع صفحه‌های عمومی SEO» نخواند؛ مرجع `@atlas/landing` شود.

کارت‌های این دو پس از بستن موج ۲ پایلوت نوشته می‌شوند.

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۸/۲۵ (ARC-M1)
