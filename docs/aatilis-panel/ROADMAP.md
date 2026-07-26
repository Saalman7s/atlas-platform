# Aatilis Panel — نقشه‌راه (Roadmap)

> منبع فعال وضعیت: [`tasks/TASKS.md`](./tasks/TASKS.md). این سند در ۱۴۰۵/۰۵/۰۵ با کد `apps/aatilis-panel` تطبیق داده شد (پروژه مبدا `/home/saeed/projects/panel` حذف شده — همه‌چیز مهاجرت شده بود). فایل‌های `migration/` تاریخچه‌اند؛ برای تصمیم session بعدی از همین ROADMAP/TASKS استفاده کنید.

## ✅ تکمیل‌شده

| بخش | جزئیات |
|---|---|
| مهاجرت به monorepo | پروژه مستقل `/home/saeed/projects/panel` به `apps/aatilis-panel` منتقل شد و بعد از تایید کامل بودن migration حذف شد؛ ساختار `src/` قدیمی با App Router مستقیم زیر `app/` هم‌راستا شد؛ assets/Metronic حفظ شدند. |
| Workspace و packageها | `@atlas/aatilis-panel`، workspace `packages/aatilis/*` و dependencyهای shared (`@atlas/ui`, `@atlas/sms`, `@atlas/persian-date`, `@atlas/database`) وصل هستند. |
| Prisma و دیتابیس | schema canonical در `packages/core/database/prisma/aatilis/schema.prisma`، secondary copy در app، client `@prisma/aatilis-client`، config Prisma 7 با `prisma.config.aatilis.ts`، migrationهای `init` و `zibal_payment_fields`. |
| Docker dev/prod | dev service روی `3005`؛ production profile `aatilis-panel` روی `127.0.0.1:3016`; image `registry.aatilis.ir/atlas/aatilis-panel`; healthcheck `/api/health`; entrypoint production migrate deploy را برای aatilis اجرا می‌کند. dev container با `atlas-postgres-dev`/`atlas-redis-dev`/`atlas-minio-dev` تست و تایید شد؛ launch config در `.claude/launch.json` اضافه شد. |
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
| **رفع باگ layout duplicate** | `app/(protected)/layout.tsx` به یک کپی stale و duplicate از `MainLayout`/`Header`/`Sidebar` زیر `app/components/layouts/main/` وصل بود (از یک commit «dedupe» ناقص باقی مانده) نه به نسخه‌ی کانونیک `layouts/main/`؛ فوتر فارسی واقعی و breadcrumb RTL فقط روی کپی duplicate اعمال شده بودند. محتوای درست به مسیر کانونیک منتقل شد، import اصلاح شد، و کل درخت duplicate (۱۴۴ فایل زیر `app/components/`) حذف شد. |
| **پاک‌سازی منوی محصول (AAT-09، بخشی)** | `MENU_SIDEBAR` بازنویسی شد: تمام بخش‌های دموی Metronic (Template, Public Profile, Network, Authentication demo, Store-Client, Store-Admin, AI Promt, Invoice Generator) حذف شدند. فقط «مدیریت هاست»، «حساب کاربری» (۳ زیرصفحه‌ی واقعی)، و «مدیریت کاربران» باقی ماندند؛ عناوین به فارسی برگشتند. کامپوننت‌های مرده‌ی `mega-menu.tsx`, `mega-menu-mobile.tsx` و پوشه‌ی `partials/mega-menu/` (فقط محتوای دمو) حذف شدند؛ دکمه‌ی دوم موبایل در هدر هم حذف شد. یک باگ جانبی هم پیدا و رفع شد: `account/page-navbar.tsx` با ایندکس عددی هاردکد (`MENU_SIDEBAR['3']`) به منو رفرنس می‌داد که بعد از کوتاه شدن آرایه اشتباه می‌شد؛ با lookup بر اساس عنوان جایگزین شد. |
| **مخفی‌سازی admin-only در منو (AAT-05، بخشی)** | «مدیریت کاربران» با `adminOnly: true` علامت خورد؛ فیلتر موجود در `sidebar-menu.tsx` (که قبلاً پیاده شده بود ولی هیچ آیتمی ازش استفاده نمی‌کرد) الان واقعاً این بخش را برای نقش USER مخفی می‌کند. Route-level protection قبلاً در middleware بود، الان render-level هم هست. |
| **Account pages — پروفایل/امنیت/صورت‌حساب واقعی شدند (AAT-01، بخشی)** | `/account/home/user-profile`: فرم واقعی ویرایش نام+آواتار وصل به `POST /api/user-management/account/profile` (آپلود S3/MinIO)، تست end-to-end با ذخیره‌ی واقعی در دیتابیس. `/account/security/overview`: کارت اطلاعات واقعی حساب (ایمیل/نقش/وضعیت/تاریخ عضویت جلالی) + فرم تغییر رمز عبور واقعی وصل به `POST /api/auth/change-password-account` (این API از قبل پیاده‌سازی شده بود ولی هیچ صفحه‌ای بهش وصل نبود). `/account/billing/basic`: کارت پلن/مصرف واقعی از مدل `Subscription` (نوع پلن، دیسک، پهنای باند، تعداد سایت، انقضا، تمدید خودکار) به‌جای اعداد جعلی دموی Metronic. «کلیدهای API» و «اعلان‌ها» از منو حذف شدند چون هیچ مدل/API واقعی پشتشان نیست. |

## 🔲 کار بعدی

### اولویت ۱ — تکمیل ریسک‌های کاربری باز

- **AAT-01 (باقی‌مانده) — Billing و Notifications** — کارت پلن واقعی شد، ولی تاریخچه‌ی پرداخت/فاکتور (از `PluginPurchase` + `DesignOrder`) هنوز نمایش داده نمی‌شود؛ نیاز به یک API جدید self-scoped دارد (دیتا هست، endpoint نیست). «اعلان‌ها» و «کلیدهای API» فعلاً از منو حذف شده‌اند چون هیچ مدل دیتابیسی ندارند — این‌ها فیچر جدید هستند (نیاز به schema+migration+API+UI)، نه صرفاً «واقعی کردن دمو».
- **AAT-09 (باقی‌مانده) — بقیه‌ی route های دمو** — بخش‌های دموی Metronic که از سایدبار حذف شدند (`public-profile`, `network`, `store-client`, `store-admin`, صفحات زیاد زیر `account/*` مثل `members/*`, `integrations`, `invite-a-friend`, `appearance`, `activity`) هنوز به‌عنوان route فیزیکی در `app/(protected)/` موجودند و مستقیم با URL قابل دسترسی‌اند. باید تصمیم گرفته شود: حذف کامل، یا نگه‌داشتن پشت یک گروه/فلگ مشخص برای مرجع توسعه.
- **File manager frontend verification** — backend کامل‌تر از پروژه مبدا است، اما باید با مرورگر تست شود: save/upload/create/rename/delete/chmod/compress/extract/download/search، permission error، path traversal، و انتخاب serverId.
- **Site provisioning واقعی** — `POST /api/sites` فعلاً رکورد DB با status `PENDING` می‌سازد؛ باید مشخص شود provision واقعی WordPress/aaPanel در همین endpoint، job جدا، یا sync بعدی انجام می‌شود.
- **Backup/restore واقعی** — `POST /api/backups` فعلاً backup record با path فرضی و size صفر می‌سازد؛ `restore` route هست، اما باید end-to-end با فایل واقعی/MinIO/aaPanel بررسی و تکمیل شود.

### اولویت ۲ — استانداردهای monorepo و UI

- **تاریخ جلالی استاندارد** — هنوز در مسیرهای محصول `toLocaleDateString('fa-IR')`/`toLocaleString('fa-IR')` دیده می‌شود: `components/sites/site-card.tsx`, `dashboard/sites/[id]/page.tsx`. باید با `@atlas/persian-date` جایگزین شود (صفحات account جدید همین الگو را رعایت می‌کنند). `dashboard/overview` هم label ماه را با `en-US` می‌سازد.
- **Toolbar duplication** — دو مسیر Toolbar/ToolbarHeading لوکال باقی مانده (`layouts/main/components/toolbar.tsx`, `partials/common/toolbar.tsx`) با حدود ۷۰ import. راه درست، generic کردن نیازهای aatilis در `@atlas/ui` و مهاجرت کنترل‌شده importهاست.
- **Local UI components audit** — `apps/aatilis-panel/components/ui/datefield.tsx` و `scrollspy.tsx` محلی‌اند. باید تصمیم شود app-specific هستند یا باید به `@atlas/ui` منتقل شوند.
- **i18n completeness** — auth/user-management هنوز placeholderهای انگلیسی و متن‌های demo زیاد دارند (صفحات account اصلی الان فارسی‌اند).

### اولویت ۳ — integration hardening

- **Zibal end-to-end در محیط واقعی** — مسیر request/verify پیاده‌سازی شده، ولی باید با merchant sandbox/real و callback URL production تست شود؛ success/failure page محصولی هم لازم است (`/dashboard/marketplace?payment=...` مقصد فعلی است، نه صفحه اختصاصی).
- **WooCommerce idempotency/business action** — webhook امضا و log دارد و `wooOrderId` را link می‌کند، اما ایجاد/تمدید subscription و mapping line item/sku به plan هنوز محصولی نشده است.
- **IranServer lifecycle** — check/register وجود دارد؛ تمدید، status polling/inquiry، DNS/migration wizard، و تصمیم احتمالی مهاجرت به ArvanCloud هنوز باز است.
- **Monitoring package** — `@aatilis/monitoring` هنوز placeholder است؛ monitoring فعلی داخل app/API مانده یا باید به package منتقل شود.
- **Email/SMS operational tests** — SMTP و SMS.ir envها مستندند، ولی ارسال واقعی و error handling production باید تست و مستند شود.

### اولویت ۴ — کیفیت و verification

- `pnpm --filter @atlas/aatilis-panel typecheck` بعد از تغییرات این session پاک اجرا شد؛ `pnpm --filter @atlas/aatilis-panel lint` هنوز اجرا نشده.
- smoke test مرورگر انجام‌شده: auth (signin/logout)، سایدبار/هدر، account/home/user-profile، account/security/overview (شامل submit واقعی profile update)، account/billing/basic. هنوز باقی مانده: dashboard/sites، domains، marketplace payment، sms، user-management.
- مستندسازی نتیجه‌ی تست‌ها در `deployment/CHECKLIST.md` هنوز انجام نشده.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۵/۰۵
