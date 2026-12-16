# معماری رشدانه

> ادغام و به‌روزرسانی سند معماری قبلی `docs/bonyad-roshd/architecture/OVERVIEW.md` با وضعیت فعلی
> اپ رشدانه (۱۴۰۵/۰۹/۲۵).

## استک فنی

- Next.js 16 (App Router) + TypeScript
- PostgreSQL + Prisma ORM با adapter `PrismaPg`
- NextAuth 4 (JWT) از `@atlas/auth` — الگوی `apps/etebar`
- Tailwind CSS v4 (RTL) + Metronic (`vendor/metronic`، layout `demo1`)
- Zustand + React Query
- ترابری زندهٔ هدف برای چت/اکسپلور: Centrifugo (Go) — فقط ترابری؛ طرح در
  [`MESSAGING_PLAN.md`](./MESSAGING_PLAN.md)

## مسیرهای کد

- App: `apps/roshdaneh`
- کد یکپارچهٔ میزبان/بنیاد: `apps/roshdaneh/bonyad`
- Schema اجتماعی/چت: `packages/core/database/prisma/roshdaneh/schema.prisma`
  (Client `@prisma/roshdaneh-client`)
- Schema میزبان/بنیاد و اکسپلور: `packages/core/database/prisma/bonyad-roshd/schema.prisma`
  (Client `@prisma/bonyad-roshd-client`، دیتابیس `bonyad_roshd_db`)
- Schema قدیمی میزبان: `packages/core/database/prisma/mizban/schema.prisma` (Client جدا)
- Configها: `packages/core/database/prisma.config.roshdaneh.ts` و
  `prisma.config.bonyad-roshd.ts`
- Branding: `apps/roshdaneh/config/branding.ts` (در صورت وجود؛ نام برند در UI/تنظیمات)

## معماری داده

- **multi-tenant مثل mizban**: کاربر می‌تواند عضو چند سازمان باشد؛
  `Organization`، `OrganizationMembership` و نقش/ماژول‌های میزبانی (`HostingModule`)
  در schema دیتابیس میزبان/بنیاد هستند. `User.organizationId` برای سازگاری باقی مانده و
  عضویت authoritative در `OrganizationMembership` است.
- **هویت یکپارچه:** احراز هویت با `User` رشدانه/بنیاد و `@atlas/auth`؛ حساب مدیر Mizban
  جداگانه ساخته نمی‌شود. نگاشت کاربر میزبان به رشدانه در `UserIdentityMap` است.
- **دو دیتابیس فعال:** دیتابیس اصلی رشدانه (`roshdaneh_db`) و دیتابیس میزبان/بنیاد
  (`bonyad_roshd_db`)؛ هر کدام Prisma client و migration جدا دارند. تغییر schema فقط در
  `packages/core` انجام می‌شود و migration با دستورالعمل
  `docs/core/DATABASE_MIGRATIONS.md` می‌رود.

## ماژول‌ها

- **میزبان (hosting):** تجربهٔ Mizban در `/dashboard/hosting` و APIهای `/api/hosting/*`؛
  ماژول مشترک tenant/membership در `packages/features/hosting` است و منطق محصولی
  میزبان در اپ می‌ماند. جزئیات: [`features/hosting-port.md`](./features/hosting-port.md).
- **ثبت‌نام و اعتکاف:** OTP بله/سفیر، تکمیل اطلاعات، درخواست عضویت سازمانی و اعتکاف؛
  جزئیات: [`registration/PLAN.md`](./registration/PLAN.md).
- **باشگاه‌ها، اکسپلور و پیام‌رسان:** `GrowthClub`/`GrowthPost` در دیتابیس میزبان و
  گفت‌وگو/پیام در دیتابیس رشدانه؛ طرح اتصال زنده در [`MESSAGING_PLAN.md`](./MESSAGING_PLAN.md).
- **اعلان و پوش:** `Notification` در رشدانه، `PushJob`/`PushSubscription` در دیتابیس
  میزبان؛ worker در `apps/roshdaneh/lib/push-queue.ts` و `instrumentation.ts`.

## متغیرهای محیطی مهم

- `ROSHDANEH_DATABASE_URL` — اتصال دیتابیس اصلی رشدانه
- `BONYAD_ROSHD_DATABASE_URL` — اتصال دیتابیس میزبان/بنیاد
- `NEXTAUTH_SECRET`، `NEXTAUTH_URL` / `BONYAD_ROSHD_NEXTAUTH_URL`
- `BONYAD_ROSHD_BALE_API_ACCESS_KEY`، `BONYAD_ROSHD_BALE_BOT_ID`، `BONYAD_ROSHD_BALE_API_URL`
- `ZIBAL_MERCHANT_ID` — درگاه پرداخت اعتکاف
- `VAPID_PUBLIC_KEY`، `VAPID_PRIVATE_KEY`، `VAPID_SUBJECT` — پوش
- `CRON_SECRET` — محافظت endpointهای زمان‌بندی‌شده
- `BONYAD_HOSTING_UPLOAD_DIR` — فقط مسیر خواندن عکس‌های محلی قدیمی میزبان (fallback مهاجرت؛ آپلود جدید در object storage است)
- `MIZBAN_UPLOAD_DIR` — فقط مسیر خواندن عکس‌های محلی قدیمی میزبان (fallback مهاجرت)
- `S3_ENDPOINT`، `S3_PORT`، `S3_USE_SSL`، `S3_REGION`، `S3_ACCESS_KEY`، `S3_SECRET_KEY`،
  `ROSHDANEH_S3_BUCKET` — object storage سازگار با S3 برای همهٔ فایل‌ها (آواتار، لوگو، مدرک
  هویتی، عکس میزبان/میزبان و فیش پرداخت). bucket باید خصوصی و پیش‌ساخته باشد. جزئیات در
  [`FILE_STORAGE_PLAN.md`](./FILE_STORAGE_PLAN.md).
- پرداخت کارت‌به‌کارت اعتکاف: کارت‌ها و تراکنش‌های بررسی‌شده در `bonyad_roshd_db`؛ فیش در
  S3 خصوصی و ارجاع آن `PaymentTransaction.receiptFileId` است. جزئیات در
  [`registration/CARD_TO_CARD_PAYMENT_PLAN.md`](./registration/CARD_TO_CARD_PAYMENT_PLAN.md).

## پورت‌ها و آدرس‌ها

- توسعهٔ محلی: `pnpm --filter @atlas/roshdaneh dev` — پورت `3022` (اثر `package.json`)
- سرور قدیمی/مستقل: پورت `3022` با `next start` (راهنما: [`PRODUCTION_SERVER.md`](./PRODUCTION_SERVER.md))
- تولید روی `services`: کانتینر روی `127.0.0.1:3019` (داخل کانتینر `3000`) از طریق Traefik
  روی `https://bonyad-roshd.ir` — جزئیات: [`DEPLOYMENT.md`](./DEPLOYMENT.md)
