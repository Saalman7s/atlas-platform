# وکیل یار — پلتفرم مدیریت دفاتر وکالت

اپ `apps/vakil-yar` در مونوریپوی اطلس. پلتفرم مدیریت پرونده، تقویم، مالی و برندینگ برای وکلا و مؤسسات حقوقی، به‌همراه فضای رزومه‌ی عمومی سئوشده.

## وضعیت

**اسپرینت ۱ از ۴ — در حال اجرا.** پروژه‌ی قراردادی با مهلت بیرونی. جزئیات در [`ROADMAP.md`](./ROADMAP.md).

## Tech stack

مطابق convention مونوریپو — هیچ‌کدام از این‌ها انتخاب آزاد نیست:

| لایه | انتخاب |
|---|---|
| فریم‌ورک | Next.js ۱۶ (App Router، Server Components) |
| ORM | Prisma ۷ — schema کانونی در `packages/core/database/prisma/vakil-yar/` |
| Backend | Route Handlers در `app/api/**` + سرویس‌ها در `lib/` (بدون NestJS) |
| UI | `@atlas/ui` + تم Metronic از `vendor/metronic` |
| احراز هویت | `@atlas/auth` — ورود با موبایل + OTP |
| پیامک | `@atlas/sms` |
| تاریخ | `@atlas/persian-date` |
| فایل | `@atlas/s3` |
| پرداخت | `@atlas/zibal` |
| موبایل | Capacitor به‌صورت لایه‌ی مشترک `packages/mobile/*` |

## شروع سریع

```bash
pnpm dev:vakil-yar
```

> ⚠️ Prisma نسخه ۷ است: `datasource` بدون `url`، و هر دستور generate/migrate به `--config` نیاز دارد نه `--schema`. قبل از دست‌زدن به دیتابیس، `AGENTS.md` ریشه‌ی مخزن را بخوان.

## مستندات

از [`INDEX.md`](./INDEX.md) شروع کن.
