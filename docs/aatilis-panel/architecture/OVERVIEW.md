# Aatilis Panel — Architecture Overview

## هدف

Aatilis Panel پنل مدیریت هاست وردپرس است: مدیریت سایت، دامنه، فایل، بکاپ، مارکت‌پلیس، پرداخت، پیامک، و کاربران. نسخه فعلی داخل Atlas Platform اجرا می‌شود و پروژه مستقل `/home/saeed/projects/panel` فقط مرجع تاریخی/مقایسه است.

## Runtime

| بخش | مقدار |
|-----|-------|
| Framework | Next.js 16 App Router |
| UI | Metronic 9.3.4 + `@atlas/ui` + چند component app-specific |
| Auth | NextAuth v4, credentials, JWT |
| Database | PostgreSQL + Prisma 7 |
| Client | `@prisma/aatilis-client` |
| Dev port | 3005 |
| Prod port | 3016 |

## ساختار کد

```text
apps/aatilis-panel/
├── app/
│   ├── (auth)/                  # signin/signup/reset/change/verify
│   ├── (protected)/             # Metronic protected layout + dashboard
│   └── api/                     # Next.js route handlers
├── components/                  # app-specific components
├── config/                      # menu/settings config
├── layouts/                     # Metronic Demo1 layout copy/customization
├── lib/                         # app services and adapters
├── providers/                   # auth/i18n/query/settings providers
├── services/                    # backup/system-log style services
└── prisma/schema.prisma         # secondary copy only

packages/core/database/prisma/aatilis/
├── schema.prisma                # canonical schema
├── prisma.config.aatilis.ts     # Prisma 7 config
└── migrations/

packages/aatilis/
├── aapanel/
├── iranserver/
├── monitoring/
├── woocommerce/
└── zibal/
```

## دیتابیس

مدل‌های فعلی با پروژه مبدا هم‌نام‌اند و در monorepo migration جدید Zibal هم دارند:

- Core: `Server`, `User`, `Subscription`, `Setting`
- WordPress hosting: `Site`, `Domain`, `Backup`
- Marketplace/payment: `Plugin`, `PluginPurchase`, `DesignPackage`, `DesignOrder`
- Communication/logging: `SMSTemplate`, `SMSLog`, `ActivityLog`, `VerificationToken`

قواعد:

- schema اصلی فقط `packages/core/database/prisma/aatilis/schema.prisma`
- app-local schema فقط کپی ثانویه برای tooling
- datasource داخل schema بدون `url`
- generate/migrate با `--config prisma.config.aatilis.ts`
- Prisma client با adapter ساخته می‌شود، نه `datasources.url`

## API سطح بالا

| مسیر | وضعیت | توضیح |
|------|-------|-------|
| `/api/auth/*` | ✅ فعال | NextAuth و auth flows |
| `/api/health` | ✅ فعال | healthcheck prod |
| `/api/dashboard/overview` | ✅ فعال | KPI و داده dashboard |
| `/api/sites/*` | 🔄 نیاز به تکمیل | CRUD/sync هست؛ provision واقعی باید audit شود |
| `/api/domains/*` | 🔄 نیاز به تکمیل | check/whois/prices/register؛ lifecycle کامل باز است |
| `/api/files/*` | 🔄 نیاز به تست | backend کامل، frontend e2e باز |
| `/api/backups/*` | 🔄 ناقص | create فعلاً record فرضی می‌سازد |
| `/api/payment/zibal/*` | ✅ پیاده | real request/verify؛ تست عملیاتی باز |
| `/api/sms` | ✅ پیاده | template و ارسال SMS |
| `/api/webhooks/woocommerce` | 🔄 نیمه‌کامل | signature/log/link؛ subscription mapping باز |
| `/api/user-management/*` | ✅ فعال | users/roles/permissions/settings/logs |

## Shared package policy

منطق reusable باید از app خارج شود:

- `@aatilis/aapanel`: پیاده‌سازی واقعی aaPanel API
- `@aatilis/iranserver`: پیاده‌سازی واقعی reseller API با fallback mock
- `@aatilis/zibal`: request/verify پرداخت
- `@aatilis/woocommerce`: verify signature و types payload
- `@aatilis/monitoring`: فعلاً placeholder؛ task باز
- SMS.ir از `@atlas/sms` استفاده می‌کند، نه package اختصاصی تکراری

## UI policy

- UI محصول باید از `@atlas/ui` و design tokens استفاده کند.
- `layouts/`, `partials/`, `app/components/partials` هنوز کپی‌های Metronic زیادی دارند؛ routeهای demo را بدون دلیل محصولی refactor نکنید.
- routeهای محصولی باید Jalali date از `@atlas/persian-date` استفاده کنند.
- routeهای demo (`public-profile`, `network`, بخش‌هایی از `store-client` و `account`) فعلاً برای مرجع Metronic نگه داشته شده‌اند، ولی نباید مبنای ادعای feature-complete بودن محصول باشند.

## بدهی‌های معماری باز

- جداسازی منوی محصول از demo/template
- یکپارچه‌سازی Toolbar با `@atlas/ui`
- تعیین تکلیف componentهای UI لوکال
- انتقال monitoring reusable به `@aatilis/monitoring`
- تعریف معماری provisioning واقعی سایت و backup/restore
