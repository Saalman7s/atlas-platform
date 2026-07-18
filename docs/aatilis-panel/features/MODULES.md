# Aatilis Panel — Modules Status

> وضعیت این جدول از کد monorepo و پروژه مبدا `/home/saeed/projects/panel` sync شده است. وضعیت‌ها: ✅ کامل/قابل اتکا، 🔄 پیاده ولی نیازمند تکمیل یا تست، 🔲 باز.

| ماژول | وضعیت | مسیرهای اصلی | یادداشت |
|------|-------|--------------|---------|
| Auth | ✅ | `(auth)/*`, `/api/auth/*`, `middleware.ts` | signin/signup/reset/change/verify و JWT session موجود است. پیام‌ها/placeholderهای فارسی کامل هنوز نیاز به polish دارد. |
| Dashboard overview | 🔄 | `(protected)/page.tsx`, `/api/dashboard/overview` | API aggregation وجود دارد؛ نمودار ماه هنوز label میلادی `en-US` دارد و UI باید smoke test شود. |
| Sites | 🔄 | `dashboard/sites/*`, `/api/sites/*` | list/create/detail/sync وجود دارد؛ create فعلاً DB record می‌سازد و provisioning واقعی WordPress/aaPanel باید مشخص/تکمیل شود. |
| Domains | 🔄 | `dashboard/domains*`, `/api/domains/*`, `@aatilis/iranserver` | check/whois/prices/register وجود دارد؛ renew/status polling/migration wizard باز است. |
| File Manager | 🔄 | `file-manager`, `/api/files/*`, `lib/file-manager/*` | backend کامل‌تر است؛ frontend e2e طبق مستند مبدا هنوز باید تست و تکمیل شود. |
| Database Manager | 🔄 | `dashboard/db-manager`, `/api/db-manager/*` | token/proxy route موجود است؛ نیاز به تست با `PHPMYADMIN_URL` واقعی. |
| Marketplace plugins | 🔄 | `dashboard/marketplace/plugins`, `/api/marketplace/plugins`, Zibal | grid/API/payment route وجود دارد؛ detail/download/purchased state باید audit شود. |
| Marketplace design | 🔄 | `dashboard/marketplace/design`, `/api/marketplace/design`, Zibal | package/order/payment وجود دارد؛ order tracking/admin notification باز است. |
| Zibal payment | 🔄 | `/api/payment/zibal/request`, `/api/payment/zibal/verify`, `@aatilis/zibal` | پیاده شده؛ تست sandbox/real و success/failure page محصولی باز است. |
| WooCommerce webhook | 🔄 | `/api/webhooks/woocommerce`, `@aatilis/woocommerce` | امضا verify و activity log ثبت می‌شود؛ subscription creation/renewal بر اساس SKU باز است. |
| SMS | ✅/🔄 | `dashboard/sms`, `/api/sms`, `lib/sms.ts` | ارسال واقعی و log دارد؛ credit balance و تست عملیاتی با کلید production باز است. |
| Backups | 🔲 | `/api/backups/*`, `services/backup-service.ts` | list/create route وجود دارد، اما create فعلاً record فرضی با size صفر است؛ backup/restore واقعی باز است. |
| Monitoring | 🔄 | `/api/monitoring/*`, `@aatilis/monitoring` | routeها وجود دارند؛ package مشترک هنوز placeholder است. |
| User Management | ✅/🔄 | `user-management/*`, `/api/user-management/*` | users/roles/permissions/logs/settings موجودند؛ تست role/permission و منوی admin-only باز است. |
| Account/Billing/Security | 🔄 | `account/*`, `/api/user-management/account*` | بخشی داده واقعی دارد، بخش زیادی هنوز Metronic demo است. اولویت audit بعدی. |
| i18n/RTL | 🔄 | `providers/i18n-provider.tsx`, `i18n/messages/fa.json` | hydration fix انجام شده؛ متن‌های انگلیسی و demo باقی‌اند. |
| Jalali dates | 🔄 | app/components/sites, dashboard/sites detail | بیشتر user-management اصلاح شده؛ چند مورد `toLocale*('fa-IR')` باقی است. |
| Production deployment | ✅/🔄 | `docker-compose.prod.yml`, `docker/prod/*` | profile و entrypoint آماده است؛ smoke test production باید ثبت شود. |

## مسیرهای demo / template

این routeها محصول نهایی محسوب نمی‌شوند مگر اینکه صریحاً productize شوند:

- `public-profile/*`
- `network/*`
- `store-client/*`
- بسیاری از زیرصفحه‌های `account/*`
- `i18n-test`
- `auth/get-started`, `auth/welcome-message`, `auth/account-deactivated`

برای production، منوی sidebar باید product-first شود و demoها از مسیر اصلی کاربر جدا شوند.
