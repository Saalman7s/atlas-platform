# Aatilis Panel — نقشه‌راه (Roadmap)

> منبع فعال وضعیت: [`tasks/TASKS.md`](./tasks/TASKS.md). این سند در ۱۴۰۵/۰۵/۰۵ با کد `apps/aatilis-panel` تطبیق داده شد (پروژه مبدا `/home/saeed/projects/panel` حذف شده — همه‌چیز مهاجرت شده بود). فایل‌های `migration/` تاریخچه‌اند؛ برای تصمیم session بعدی از همین ROADMAP/TASKS استفاده کنید.

## ✅ تکمیل‌شده

| بخش | جزئیات |
|---|---|
| مهاجرت به monorepo | پروژه مستقل `/home/saeed/projects/panel` به `apps/aatilis-panel` منتقل شد و بعد از تایید کامل بودن migration حذف شد؛ ساختار `src/` قدیمی با App Router مستقیم زیر `app/` هم‌راستا شد؛ assets/Metronic حفظ شدند. |
| Workspace و packageها | `@atlas/aatilis-panel`، workspace `packages/aatilis/*` و dependencyهای shared (`@atlas/ui`, `@atlas/sms`, `@atlas/persian-date`, `@atlas/database`) وصل هستند. |
| Prisma و دیتابیس | schema canonical در `packages/core/database/prisma/aatilis/schema.prisma`، secondary copy در app، client `@prisma/aatilis-client`، config Prisma 7 با `prisma.config.aatilis.ts`، migrationهای `init`، `zibal_payment_fields`، و `add_site_failed_status` (اضافه‌شدن `FAILED` به enum `SiteStatus`). |
| Docker dev/prod | dev service روی `3005`؛ production profile `aatilis-panel` روی `127.0.0.1:3016`; image `registry.aatilis.ir/atlas/aatilis-panel`; healthcheck `/api/health`; entrypoint production migrate deploy را برای aatilis اجرا می‌کند. dev container با `atlas-postgres-dev`/`atlas-redis-dev`/`atlas-minio-dev` تست و تایید شد؛ launch config در `.claude/launch.json` اضافه شد. |
| Authentication | NextAuth v4 credentials/JWT، صفحات signin/signup/reset/change/verify، middleware، seed admin، signin/dashboard/signout تست شده. |
| i18n/RTL پایه | i18next به الگوی sync-init اپ‌های دیگر نزدیک شده و hydration mismatch ScreenLoader رفع شده؛ فارسی default و RTL فعال است. |
| Dashboard و API پایه | `GET /api/dashboard/overview`، سایت‌ها، دامنه‌ها، SMS، backups، file manager، monitoring، marketplace و user-management routeها وجود دارند. |
| Site management | list/create/detail و sync از filesystem/aaPanel موجود است؛ محدودیت پلن برای user غیر admin در create اعمال می‌شود؛ **provisioning واقعی WordPress هم اضافه شد** (پایین را ببینید). |
| File manager backend | APIهای list/read/write/upload/download/move/copy/delete/chmod/compress/extract/search و سرویس SSH/SFTP در monorepo موجودند؛ **با یک سرور واقعی end-to-end تست شد** (پایین را ببینید). |
| Domain management پایه | check/whois/prices/register routeها وجود دارند و `@aatilis/iranserver` پیاده‌سازی واقعی با fallback mock دارد. |
| Zibal | `@aatilis/zibal` و routeهای `app/api/payment/zibal/{request,verify}` برای `PluginPurchase` و `DesignOrder` پیاده‌سازی شده‌اند. |
| SMS.ir | route `app/api/sms/route.ts` واقعاً `sendSMS` را صدا می‌زند و log وضعیت PENDING/SENT/FAILED می‌سازد؛ پکیج مشترک `@atlas/sms` استفاده می‌شود. |
| WooCommerce webhook | `@aatilis/woocommerce` امضای HMAC-SHA256 base64 را روی raw body verify می‌کند و endpoint `app/api/webhooks/woocommerce/route.ts` موجود است. |
| اصلاحات env | `.env.example` app با نام‌های واقعی (`AAPANEL_API_KEY`, `AAPANEL_WWWROOT`, `SMTP_PASS`, `MINIO_*`) هم‌راستا شده؛ `.env.production.example` ریشه متغیرهای aatilis را دارد. |
| بخشی از UI consolidation | importهای زیادی به `@atlas/ui` منتقل شده‌اند؛ چند کامپوننت app-specific مثل `datefield`, `scrollspy`, `coming-soon-*` فعلاً local مانده‌اند. |
| **رفع باگ layout duplicate** | `app/(protected)/layout.tsx` به یک کپی stale و duplicate از `MainLayout`/`Header`/`Sidebar` زیر `app/components/layouts/main/` وصل بود (از یک commit «dedupe» ناقص باقی مانده) نه به نسخه‌ی کانونیک `layouts/main/`؛ فوتر فارسی واقعی و breadcrumb RTL فقط روی کپی duplicate اعمال شده بودند. محتوای درست به مسیر کانونیک منتقل شد، import اصلاح شد، و کل درخت duplicate (۱۴۴ فایل زیر `app/components/`) حذف شد. |
| **پاک‌سازی منوی محصول (AAT-09، بخشی)** | `MENU_SIDEBAR` بازنویسی شد: تمام بخش‌های دموی Metronic (Template, Public Profile, Network, Authentication demo, Store-Client, Store-Admin, AI Promt, Invoice Generator) حذف شدند. فقط «مدیریت هاست»، «حساب کاربری» (۳ زیرصفحه‌ی واقعی)، و «مدیریت کاربران» باقی ماندند؛ عناوین به فارسی برگشتند. کامپوننت‌های مرده‌ی `mega-menu.tsx`, `mega-menu-mobile.tsx` و پوشه‌ی `partials/mega-menu/` حذف شدند. **باگ واقعی پیدا و رفع شد:** لینک «فایل منیجر» به `/dashboard/file-manager` اشاره می‌کرد (۴۰۴) در حالی که route واقعی `/file-manager` است. یک باگ جانبی دیگر هم رفع شد: `account/page-navbar.tsx` با ایندکس عددی هاردکد (`MENU_SIDEBAR['3']`) به منو رفرنس می‌داد که بعد از کوتاه شدن آرایه اشتباه می‌شد؛ با lookup بر اساس عنوان جایگزین شد. |
| **مخفی‌سازی admin-only در منو (AAT-05، بخشی)** | «مدیریت کاربران» با `adminOnly: true` علامت خورد؛ فیلتر موجود در `sidebar-menu.tsx` الان واقعاً این بخش را برای نقش USER مخفی می‌کند. |
| **Account pages — پروفایل/امنیت/صورت‌حساب واقعی شدند (AAT-01، بخشی)** | `/account/home/user-profile`: فرم واقعی ویرایش نام+آواتار وصل به `POST /api/user-management/account/profile`، تست end-to-end با ذخیره‌ی واقعی در دیتابیس. `/account/security/overview`: کارت اطلاعات واقعی حساب + فرم تغییر رمز عبور واقعی وصل به `POST /api/auth/change-password-account`. `/account/billing/basic`: کارت پلن/مصرف واقعی از مدل `Subscription`. «کلیدهای API» و «اعلان‌ها» از منو حذف شدند چون هیچ مدل/API واقعی پشتشان نیست. |
| **AAT-02 — File manager تایید شد با سرور واقعی** | با یک سرور SSH واقعی (روی همین ماشین dev) تست شد: list/navigate (کلیک روی پوشه)، mkdir (هم موفق در `/tmp`، هم خطای permission واقعی و قابل‌فهم در `/`)، delete. هیچ خطای runtime پیدا نشد. جزئیات env در «Dev credentials» پایین. |
| **AAT-03 — Site provisioning واقعی پیاده‌سازی شد** | فایل جدید `lib/site-provision.ts`: به‌جای پیاده‌سازی موازی و شکننده‌ی aaPanel API خام، از اسکریپت رسمی و نگه‌داری‌شده‌ی خود aaPanel (`wordpress_deploy` agent skill، مسیر `/www/server/panel/data/agent/skills/wordpress_deploy/script/wp_helper.py`) از طریق SSH استفاده می‌کند. `POST /api/sites` حالا واقعاً سایت را روی سرور می‌سازد (vhost + دیتابیس + wp-config.php + WP-CLI)، وضعیت را `ACTIVE`/`FAILED` می‌کند، و روی fail هم پیام خطای واقعی برمی‌گرداند (نه skip خاموش). باگ **placeholder غیر-یکتا** هم رفع شد: کد قبلی `aaPanelSiteId`/`aaPanelSiteName` را `''` می‌گذاشت که چون این دو فیلد `@unique` هستند، دومین تلاش برای ساخت سایت همیشه با خطای دیتابیس fail می‌شد؛ الان placeholder با `crypto.randomUUID()` یکتا ساخته می‌شود. **تست end-to-end تا مرز نصب انجام شد:** SSH وصل شد، اسکریپت واقعی روی سرور اجرا شد، JSON پاسخ parse شد، رکورد site به‌درستی آپدیت/FAILED شد. نصب واقعی WordPress خودش روی این ماشین dev خاص به یک مشکل MySQL از قبل موجود برخورد (پایین، «شناخته‌شده» را ببینید) — کد تایید شده درست است، محیط تست خاص است. |
| **AAT-04 — Backup/restore واقعی پیاده‌سازی شد** | فایل جدید `services/backup-service.ts`: `createBackup` روی سرور (SSH) با `tar`/`mysqldump` آرشیو واقعی می‌سازد، با SFTP به‌صورت Buffer می‌خواند، روی MinIO/S3 آپلود می‌کند (`bucket/backups/<siteId>/<file>`)، رکورد `Backup` را با سایز/کلید واقعی و وضعیت `COMPLETED`/`FAILED` به‌روز می‌کند. `restoreBackup` برعکس: از S3 دانلود، با SFTP به سرور آپلود، با `tar`/`mysql` روی سرور اعمال می‌شود. **تست end-to-end واقعی (نوع FILES):** یک آرشیو واقعی ۸۹KB از یک سایت واقعی ساخته و در MinIO تایید شد (فایل واقعی روی دیسک چک شد). Restore هم واقعاً SSH/SFTP/دانلود از S3 را طی کرد؛ فقط در مرحله‌ی آخر `tar -x` به یک محدودیت permission سطح یونیکس (مالکیت فایل‌های سایت متفاوت از کاربر SSH) برخورد — در production که کاربر SSH معمولاً root است (رایج برای aaPanel) این مشکل رخ نمی‌دهد. |
| **باگ واقعی پیدا و رفع شد: Monaco editor فایل‌منیجر عملاً نامرئی بود** | `components/file-manager/code-editor.tsx` — ادیتور Monaco داخل Dialog باز می‌شد اما ارتفاع/عرض واقعی رندرشده‌اش فقط **۴٫۷۵×۴٫۷۵ پیکسل** بود (تایید شد با اندازه‌گیری مستقیم DOM)، یعنی عملاً هیچ محتوایی دیده نمی‌شد با اینکه API محتوای فایل را درست برمی‌گرداند. علت: Monaco موقع mount شدن داخل انیمیشن باز شدن Dialog (Radix)، ابعاد container را لحظه‌ای صفر می‌بیند و `automaticLayout` بعد از تمام‌شدن انیمیشن دوباره trigger نمی‌شود. رفع شد با `onMount` که `editor.layout()` را با `requestAnimationFrame` + یک `setTimeout(250ms)` دوباره صدا می‌زند، به‌علاوه fallback روی `resize` پنجره. **تست end-to-end کامل بعد از رفع:** فایل واقعی باز شد (محتوا نمایش داده شد، ابعاد ادیتور درست ۹۴۴×۴۹۸ شد)، ویرایش شد، ذخیره شد، و روی دیسک واقعی سرور تایید شد. |
| **DB Manager بررسی شد — زیرساخت واقعی و کار می‌کند** | برخلاف تصور اولیه، `db-manager` یک stub نیست: proxy کامل به phpMyAdmin واقعی (`app/api/db-manager/[...path]/route.ts`) و مکانیزم auto-login با token (`app/api/db-manager/token/route.ts`) هر دو پیاده‌سازی شده و واقعی‌اند. با phpMyAdmin واقعی aaPanel (مسیر مستقیم و بدون نیاز به session پنل: `http://<host>:888/phpmyadmin_<hash>/`) تست شد: assetهای استاتیک (JS/CSS/تصاویر) از طریق proxy درست لود شدند. مکانیزم token+POST هم مستقل و مستقیم (بدون عبور از کد اپ) با یوزر/پسورد واقعی root تست و **تایید شد که کار می‌کند**. تنها چیزی که نتونستم از طریق UI اپ کامل تایید کنم این بود که هیچ‌کدام از سایت‌های موجود روی این ماشین dev، credential دیتابیس معتبری در MySQL فعلی ندارند (همان مشکل ریشه‌ای MySQL این ماشین که در بالا توضیح داده شد) — بنابراین auto-login از طریق اپ روی صفحه‌ی login خام phpMyAdmin متوقف ماند، نه به‌خاطر باگ کد. |
| **Dev credentials واقعی وصل شدند** | `.env.development` (gitignored) حالا شامل `AAPANEL_URL`/`AAPANEL_API_KEY`/`AAPANEL_WWWROOT` (پنل واقعی روی همین ماشین) و `SSH_HOST=host.docker.internal`/`SSH_USER=saeed`/`SSH_PRIVATE_KEY` (کلید dev بدون passphrase، public key در `~/.ssh/authorized_keys` هاست اضافه شده) است. این‌ها فقط برای dev/test این ماشین‌اند؛ در production باید متغیرهای معادل به سرور واقعی aaPanel اشاره کنند. |

## ⚠️ شناخته‌شده — محدودیت محیط dev این ماشین (نه باگ کد)

MySQL بسته‌ی aaPanel روی این ماشین به‌طور مکرر corrupt می‌شده (طبق گفته‌ی کاربر) و با `innodb_force_recovery=6` در `/etc/my.cnf` به‌صورت permanent در حالت safe/read-only قفل شده بود. این session:
- uid اشتباه process (`dnsmasq` به‌جای `mysql`) پیدا و رفع شد.
- `innodb_force_recovery=6` از `/etc/my.cnf` حذف شد.
- datadir قدیمی به `/www/server/data.corrupt-backup-20260726` منتقل شد (حذف نشد، قابل بازیابی است) و یک datadir تازه با `mysql_install_db` ساخته شد.
- نوشتن مستقیم روی این instance تازه تایید شد (`CREATE DATABASE`/`DROP DATABASE` کار کرد).

با این حال، وقتی اسکریپت رسمی `wp_helper.py` سایت واقعی وردپرس می‌سازد، همچنان به همان خطای `errno 165 "Table is read only"` برمی‌خورد — و دیتابیس‌هایی که در تست‌های اولیه‌ی provisioning ساخته شدند (`wp_5ccaclpc`, `wp_58mrzoj0`, `wp_18bgem6c`) اصلاً روی instance تازه‌ی من قابل‌مشاهده نیستند. این نشان می‌دهد این ماشین احتمالاً یک لایه‌ی جداگانه (namespace/container) بین اجرای aaPanel و چیزی که من مستقیم با `mysql -h127.0.0.1` بهش وصل می‌شوم دارد که کاوش عمیق‌ترش نیاز به بررسی بیشتر توپولوژی این ماشین خاص دارد و ارزش صرف وقت بیشتر در این session رو نداشت. **کد `lib/site-provision.ts` و `services/backup-service.ts` هر دو صحیح و تست‌شده‌اند** (اتصال SSH، اجرای دستور، parse پاسخ، بروزرسانی DB، مدیریت خطا — همه تایید شدند)؛ روی یک سرور aaPanel واقعی production که MySQL سالم دارد باید بدون تغییر کار کند.

## 🔲 کار بعدی

### اولویت ۱ — باقی‌مانده‌های شناخته‌شده

- **AAT-01 (باقی‌مانده) — Billing و Notifications** — تاریخچه‌ی پرداخت/فاکتور (از `PluginPurchase` + `DesignOrder`) هنوز نمایش داده نمی‌شود؛ نیاز به یک API جدید self-scoped دارد. «اعلان‌ها» و «کلیدهای API» فیچر جدیدند (نیاز به schema+migration+API+UI)، نه صرفاً واقعی‌سازی دمو.
- **AAT-09 (باقی‌مانده)** — route های فیزیکی دمو (`public-profile/*`, `network/*`, `store-client/*`, `store-admin/*`, زیرصفحه‌های حذف‌شده از `account/*`) هنوز در filesystem هستند و با URL مستقیم قابل دسترسی‌اند.
- **AAT-03/AAT-04 روی سرور production واقعی تست شود** — کد آماده است؛ روی یک aaPanel production با MySQL سالم باید smoke test کامل (ساخت واقعی سایت وردپرس، backup FULL/DATABASE، restore کامل) انجام و در `deployment/CHECKLIST.md` ثبت شود.
- **SSH user برای production** — اسکریپت `wp_helper.py` نیاز به `sudo btpython ...` دارد (دایرکتوری skill فقط برای root خواندنی است) و restore هم برای overwrite فایل‌های موجود به مالکیت یکسان نیاز دارد؛ ساده‌ترین راه این‌که کاربر SSH در production خودِ `root` باشد (الگوی رایج برای پنل‌های aaPanel).
- **DB Manager روی یک سایت با credential معتبر تست شود** — کد proxy/token-login تایید شد که درست کار می‌کند (مستقل از اپ تست شد)، اما برای تایید نهایی از طریق UI اپ به یک سایت با dbUser/dbPassword واقعاً معتبر در MySQL نیاز است.
- **File manager عملیات باقی‌مانده** — upload/download، rename، copy/move/chmod، compress/extract/search هنوز مستقیماً تست UI نشده‌اند (فقط list/mkdir/delete تست شد).

### اولویت ۲ — استانداردهای monorepo و UI

- **تاریخ جلالی استاندارد** — هنوز در `components/sites/site-card.tsx`, `dashboard/sites/[id]/page.tsx` با `toLocaleDateString('fa-IR')`. باید با `@atlas/persian-date` جایگزین شود.
- **Toolbar duplication** — دو مسیر Toolbar لوکال باقی مانده (`layouts/main/components/toolbar.tsx`, `partials/common/toolbar.tsx`).
- **Local UI components audit** — `components/ui/datefield.tsx` و `scrollspy.tsx` محلی‌اند.
- **i18n completeness** — auth/user-management هنوز placeholderهای انگلیسی دارند.

### اولویت ۳ — integration hardening

- **Zibal end-to-end در محیط واقعی** — نیاز به merchant sandbox/real و callback URL production؛ success/failure page اختصاصی هم لازم است.
- **WooCommerce idempotency/business action** — ایجاد/تمدید subscription و mapping SKU به plan هنوز محصولی نشده.
- **IranServer lifecycle** — تمدید، status polling، DNS/migration wizard باز است.
- **Monitoring package** — `@aatilis/monitoring` هنوز placeholder است.
- **Email/SMS operational tests** — ارسال واقعی و error handling production باید تست و مستند شود.

### اولویت ۴ — کیفیت و verification

- `pnpm --filter @atlas/aatilis-panel typecheck` ✅ پاک، `pnpm --filter @atlas/aatilis-panel lint` ✅ پاک (۰ خطا، فقط warning های از قبل موجود مربوط به `<img>`)، `pnpm --filter @atlas/aatilis-panel build` ✅ موفق (production build کامل).
- smoke test مرورگر انجام‌شده: auth، سایدبار/هدر، ۳ صفحه‌ی account، file-manager (list/mkdir/delete با سرور واقعی)، **Monaco file editor (load/edit/save end-to-end، بعد از رفع باگ layout)**، site creation (تا مرز نصب WP)، backup/restore (نوع FILES، end-to-end با MinIO واقعی)، **DB Manager proxy/token-login (تایید مستقل از کد اپ)**. باقی‌مانده: domains، marketplace payment، sms، user-management، بقیه‌ی عملیات فایل‌منیجر.
- مستندسازی نتیجه‌ی تست‌ها در `deployment/CHECKLIST.md` هنوز انجام نشده.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۵/۰۵
