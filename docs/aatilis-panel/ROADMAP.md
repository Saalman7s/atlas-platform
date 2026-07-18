# Aatilis Panel — نقشه‌راه (Roadmap)

> منبع فعال وضعیت: [`tasks/TASKS.md`](./tasks/TASKS.md). این سند در ۱۴۰۵/۰۴/۲۸ با کد `apps/aatilis-panel` و پروژه مبدا `/home/saeed/projects/panel` تطبیق داده شد. فایل‌های `migration/` تاریخچه‌اند؛ برای تصمیم session بعدی از همین ROADMAP/TASKS استفاده کنید.

## ✅ تکمیل‌شده

| بخش | جزئیات |
|---|---|
| مهاجرت به monorepo | پروژه مستقل `/home/saeed/projects/panel` به `apps/aatilis-panel` منتقل شد؛ ساختار `src/` قدیمی با App Router مستقیم زیر `app/` هم‌راستا شد؛ assets/Metronic حفظ شدند. |
| Workspace و packageها | `@atlas/aatilis-panel`، workspace `packages/aatilis/*` و dependencyهای shared (`@atlas/ui`, `@atlas/sms`, `@atlas/persian-date`, `@atlas/database`) وصل هستند. |
| Prisma و دیتابیس | schema canonical در `packages/core/database/prisma/aatilis/schema.prisma`، secondary copy در app، client `@prisma/aatilis-client`، config Prisma 7 با `prisma.config.aatilis.ts`، migrationهای `init` و `zibal_payment_fields`. |
| Docker dev/prod | dev service روی `3005`؛ production profile `aatilis-panel` روی `127.0.0.1:3016`; image `registry.aatilis.ir/atlas/aatilis-panel`; healthcheck `/api/health`; entrypoint production migrate deploy را برای aatilis اجرا می‌کند. |
| Authentication | NextAuth v4 credentials/JWT، صفحات signin/signup/reset/change/verify، middleware، seed admin، signin/dashboard/signout تست شده. |
| i18n/RTL پایه | i18next به الگوی sync-init اپ‌های دیگر نزدیک شده و hydration mismatch ScreenLoader رفع شده؛ فارسی default و RTL فعال است. |
| Dashboard و API پایه | `GET /api/dashboard/overview`، سایت‌ها، دامنه‌ها، SMS، backups، file manager، monitoring، marketplace و user-management routeها وجود دارند. |
| Site management پایه | list/create/detail و sync از filesystem/aaPanel موجود است؛ محدودیت پلن برای user غیر admin در create اعمال می‌شود. |
| File manager backend | APIهای list/read/write/upload/download/move/copy/delete/chmod/compress/extract/search و سرویس SSH/SFTP در monorepo موجودند. |
| Domain management پایه | check/whois/prices/register routeها وجود دارند و `@aatilis/iranserver` پیاده‌سازی واقعی با fallback mock دارد. |
| Zibal | `@aatilis/zibal` و routeهای `app/api/payment/zibal/{request,verify}` برای `PluginPurchase` و `DesignOrder` پیاده‌سازی شده‌اند. |
| SMS.ir | route `app/api/sms/route.ts` واقعاً `sendSMS` را صدا می‌زند و log وضعیت PENDING/SENT/FAILED می‌سازد؛ پکیج مشترک `@atlas/sms` استفاده می‌شود. |
| WooCommerce webhook | `@aatilis/woocommerce` امضای HMAC-SHA256 base64 را روی raw body verify می‌کند و endpoint `app/api/webhooks/woocommerce/route.ts` موجود است. |
| اصلاحات env | `.env.example` app با نام‌های واقعی (`AAPANEL_API_KEY`, `AAPANEL_WWWROOT`, `SMTP_PASS`, `MINIO_*`) هم‌راستا شده؛ `.env.production.example` ریشه متغیرهای aatilis را دارد. |
| بخشی از UI consolidation | importهای زیادی به `@atlas/ui` منتقل شده‌اند؛ چند کامپوننت app-specific مثل `datefield`, `scrollspy`, `coming-soon-*` فعلاً local مانده‌اند. |

## 🔲 کار بعدی

### اولویت ۱ — sync محصول با وضعیت واقعی و حذف ریسک‌های کاربری

- **Account product pages** — مسیرهای `account/home/*`, `account/billing/*`, `account/security/*`, `account/notifications`, `account/api-keys` هنوز ترکیبی از Metronic demo و داده واقعی‌اند. مسیرهای اصلی `account/home` و `account/billing` بخشی از داده واقعی را می‌خوانند، اما زیرصفحه‌های زیاد هنوز placeholder/demo هستند و باید یا محصولی شوند یا از منوی محصول خارج شوند.
- **File manager frontend verification** — backend کامل‌تر از پروژه مبدا است، اما باید با مرورگر تست شود: save/upload/create/rename/delete/chmod/compress/extract/download/search، permission error، path traversal، و انتخاب serverId. مستند قدیمی مبدا هم frontend را "In Progress" نشان می‌داد.
- **Site provisioning واقعی** — `POST /api/sites` فعلاً رکورد DB با status `PENDING` می‌سازد؛ باید مشخص شود provision واقعی WordPress/aaPanel در همین endpoint، job جدا، یا sync بعدی انجام می‌شود. checklist مبدا برای نصب WP/نمایش credential/redirect هنوز باز بود.
- **Backup/restore واقعی** — `POST /api/backups` فعلاً backup record با path فرضی و size صفر می‌سازد؛ `restore` route هست، اما باید end-to-end با فایل واقعی/MinIO/aaPanel بررسی و تکمیل شود.
- **Admin-only menu visibility** — `TODO.md` مبدا هم باز نشان داده بود: آیتم‌های admin باید برای USER role در render منو مخفی شوند، نه فقط middleware/API.

### اولویت ۲ — استانداردهای monorepo و UI

- **تاریخ جلالی استاندارد** — هنوز در مسیرهای محصول `toLocaleDateString('fa-IR')`/`toLocaleString('fa-IR')` دیده می‌شود: `components/sites/site-card.tsx`, `dashboard/sites/[id]/page.tsx`. باید با `@atlas/persian-date` جایگزین شود. `dashboard/overview` هم label ماه را با `en-US` می‌سازد.
- **Toolbar duplication** — سه مسیر Toolbar/ToolbarHeading لوکال وجود دارد (`layouts/main/components/toolbar.tsx`, `partials/common/toolbar.tsx`, کپی‌های زیر `app/components/...`) و حدود ۷۰ import دارند. راه درست، generic کردن نیازهای aatilis در `@atlas/ui` و مهاجرت کنترل‌شده importهاست.
- **Local UI components audit** — `apps/aatilis-panel/components/ui/datefield.tsx` و `scrollspy.tsx` محلی‌اند. باید تصمیم شود app-specific هستند یا باید به `@atlas/ui` منتقل شوند.
- **Demo routes policy** — routeهای خالص Metronic (`public-profile`, `network`, `store-client`, بخش زیادی از `account/*`) هنوز در sidebar هستند. برای محصول production باید منوی محصول از دمو جدا شود یا routeهای demo پشت feature flag بمانند.
- **i18n completeness** — auth/account/user-management هنوز placeholderهای انگلیسی و متن‌های demo زیاد دارند. اولویت با مسیرهای محصول و auth است.

### اولویت ۳ — integration hardening

- **Zibal end-to-end در محیط واقعی** — مسیر request/verify پیاده‌سازی شده، ولی باید با merchant sandbox/real و callback URL production تست شود؛ success/failure page محصولی هم لازم است (`/dashboard/marketplace?payment=...` مقصد فعلی است، نه صفحه اختصاصی).
- **WooCommerce idempotency/business action** — webhook امضا و log دارد و `wooOrderId` را link می‌کند، اما ایجاد/تمدید subscription و mapping line item/sku به plan هنوز محصولی نشده است.
- **IranServer lifecycle** — check/register وجود دارد؛ تمدید، status polling/inquiry، DNS/migration wizard، و تصمیم احتمالی مهاجرت به ArvanCloud هنوز باز است.
- **Monitoring package** — `@aatilis/monitoring` هنوز placeholder است؛ monitoring فعلی داخل app/API مانده یا باید به package منتقل شود.
- **Email/SMS operational tests** — SMTP و SMS.ir envها مستندند، ولی ارسال واقعی و error handling production باید تست و مستند شود.

### اولویت ۴ — کیفیت و verification

- اجرای دوباره `pnpm --filter @atlas/aatilis-panel typecheck` و `pnpm --filter @atlas/aatilis-panel lint` بعد از آخرین تغییرات agentهای دیگر.
- smoke test مرورگر برای auth، dashboard، sites، domains، marketplace payment، sms، user-management.
- مستندسازی نتیجه تست‌ها در `deployment/CHECKLIST.md`.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۴/۲۸
