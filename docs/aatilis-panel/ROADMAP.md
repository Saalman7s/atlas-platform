# Aatilis Panel — نقشه‌راه (Roadmap)

> منبع فعال وضعیت: [`tasks/TASKS.md`](./tasks/TASKS.md). این سند در ۱۴۰۵/۰۵/۰۵ با کد `apps/aatilis-panel` تطبیق داده شد (پروژه مبدا `/home/saeed/projects/panel` حذف شده — همه‌چیز مهاجرت شده بود). فایل‌های `migration/` تاریخچه‌اند؛ برای تصمیم session بعدی از همین ROADMAP/TASKS استفاده کنید.

## ✅ تکمیل‌شده

| بخش | جزئیات |
|---|---|
| مهاجرت به monorepo | پروژه مستقل `/home/saeed/projects/panel` به `apps/aatilis-panel` منتقل شد و بعد از تایید کامل بودن migration حذف شد. |
| Workspace و packageها | `@atlas/aatilis-panel`، workspace `packages/aatilis/*` و dependencyهای shared وصل هستند. |
| Prisma و دیتابیس | schema canonical در `packages/core/database/prisma/aatilis/schema.prisma`، client `@prisma/aatilis-client`، migrationهای `init`، `zibal_payment_fields`، `add_site_failed_status` (enum `SiteStatus.FAILED`). |
| Docker dev/prod | dev روی `3005`، production profile روی `127.0.0.1:3016`. dev container با `atlas-postgres-dev`/`atlas-redis-dev`/`atlas-minio-dev` تست شده. |
| Authentication | NextAuth v4 credentials/JWT کامل تست شده. |
| i18n/RTL پایه | فارسی default و RTL فعال. |
| Domain management پایه | check/whois/prices/register + `@aatilis/iranserver`. |
| Zibal / SMS.ir / WooCommerce webhook | هر سه پیاده‌سازی واقعی دارند (جزئیات در تسک‌های قبلی). |
| اصلاحات env | env fileها با نام‌های واقعی هم‌راستا شدند. |
| **رفع باگ layout duplicate** | `app/(protected)/layout.tsx` به کپی stale داخل `app/components/layouts/main/` وصل بود؛ به نسخه‌ی کانونیک `layouts/main/` وصل شد و کپی (۱۴۴ فایل) حذف شد. |
| **پاک‌سازی منوی محصول (AAT-09)** | `MENU_SIDEBAR` فقط «مدیریت هاست»، «حساب کاربری» (۳ صفحه‌ی واقعی)، «مدیریت کاربران» دارد. کامپوننت‌های دموی مرده حذف شدند. لینک‌های ۴۰۴ (فایل‌منیجر در سایدبار و در ریدایرکت `sites/[id]/files`) رفع شدند. |
| **مخفی‌سازی admin-only در منو (AAT-05)** | «مدیریت کاربران» با `adminOnly: true`، فیلتر واقعاً کار می‌کند — با یک کاربر USER واقعی تست شد. |
| **Account pages واقعی شدند (AAT-01، بخشی)** | پروفایل/امنیت/صورت‌حساب سه‌تایی به API/مدل واقعی وصل و تست شدند. |
| **AAT-02 — File manager: همه‌ی عملیات واقعی تست و رفع باگ شدند** | با یک سرور SSH واقعی و یک سایت وردپرس واقعی (مالک `www`) end-to-end تست شد: list/navigate، mkdir، delete، rename، chmod، download، copy، move، compress، extract، upload، Monaco edit+save، search. جزئیات باگ‌های پیدا و رفع‌شده پایین را ببینید. |
| **AAT-03 — Site provisioning واقعی WordPress** | `lib/site-provision.ts` با اسکریپت رسمی aaPanel (`wordpress_deploy`) روی SSH. **کاملاً end-to-end تست شد، شامل نصب واقعی WordPress** (بعد از رفع مشکل MySQL این ماشین — پایین را ببینید). |
| **AAT-04 — Backup/restore واقعی** | `services/backup-service.ts` با tar/mysqldump/SFTP/MinIO. **backup و restore واقعی نوع FILES و DATABASE هر دو end-to-end تست شدند**، شامل تست کامل روی دیتابیس واقعی یک سایت (نه فقط فایل). |
| **DB Manager تایید شد** | Proxy واقعی به phpMyAdmin aaPanel + auto-login با token. با یک کاربر واقعی و credential دیتابیس واقعی (بعد از رفع باگ زیر) **end-to-end تست شد و کار می‌کند** — کاربر لاگین‌شده دقیقاً فقط دیتابیس سایت خودش را می‌بیند. |
| **مشکل MySQL این ماشین به‌طور کامل رفع شد** | جزئیات در بخش پایین. |
| **تست کامل با یک کاربر USER واقعی (نه ادمین)** | یک کاربر ساخته و یک سایت واقعی بهش اختصاص داده شد؛ تایید شد که: فقط سایت خودش را می‌بیند (نه ۳ سایت دیگر)، منوی «مدیریت کاربران» را نمی‌بیند، فایل‌های سایت خودش را می‌تواند ببیند/ویرایش/ذخیره کند، وارد phpMyAdmin دیتابیس خودش می‌شود، و می‌تواند از دیتابیس خودش backup بگیرد و restore کند. |

## 🐛 باگ‌های واقعی پیدا و رفع‌شده (این session)

1. **منوی «فایل منیجر» ۴۰۴ می‌داد** — لینک به `/dashboard/file-manager` اشاره داشت، route واقعی `/file-manager` است. هم در `menu.config.ts` هم در ریدایرکت `dashboard/sites/[id]/files/page.tsx` رفع شد.
2. **`account/page-navbar.tsx`** با ایندکس عددی هاردکد (`MENU_SIDEBAR['3']`) کار می‌کرد؛ بعد از کوتاه شدن منو اشتباه می‌شد. با lookup بر اساس عنوان رفع شد.
3. **Monaco editor عملاً نامرئی بود** (۴٫۷۵×۴٫۷۵ پیکسل) چون داخل انیمیشن باز شدن Dialog mount می‌شد و `automaticLayout` دیگر trigger نمی‌شد. با `onMount` + `editor.layout()` دستی رفع شد.
4. **placeholder غیر-یکتا در site creation** — `aaPanelSiteId`/`aaPanelSiteName` قبلاً `''` می‌شدند؛ چون این دو فیلد `@unique` هستند دومین سایت همیشه fail می‌شد. با `crypto.randomUUID()` رفع شد.
5. **stale closure در جدول فایل‌منیجر** — `columns` با `useMemo([activeEntries, baseDir])` بدون `currentPath` در deps ساخته می‌شد؛ در نتیجه دیالوگ کپی/انتقال همیشه مسیر مقصد پیش‌فرض اشتباه (قدیمی) می‌گرفت. `currentPath` به deps اضافه شد.
6. **باگ منطقی در دیالوگ کپی/انتقال** — کد همیشه `dest + '/' + basename` می‌ساخت ولی فیلد و پیش‌فرضش یک «مسیر کامل» نشان می‌داد؛ تایپ یک مسیر کامل باعث تودرتو شدن اشتباه مسیر می‌شد. فیلد به «پوشه‌ی مقصد» تغییر کرد و پیش‌فرض به‌جای مسیر کامل، فقط پوشه‌ی جاری شد.
7. **باگ سیستمی در همه‌ی دیالوگ‌های فایل‌منیجر (Rename/Chmod/PathAction/Compress/NewFolder/NewFile)** — همه با `useState(defaultValue)` + `onOpenChange` بازنشانی می‌شدند، ولی چون این دیالوگ‌ها همیشه mounted هستند و parent فقط prop `open` را عوض می‌کند، `onOpenChange` Radix برای این تغییر صدا زده نمی‌شود؛ در نتیجه فقط مقدار لحظه‌ی mount اول باقی می‌ماند. با الگوی `prevOpen` (که از قبل فقط در `ExtractDialog` درست پیاده شده بود) در همه جا یکسان شد.
8. **`writeFile` مستقیم با SFTP (به‌عنوان کاربر SSH) می‌نوشت** و فرض می‌کرد کاربر SSH همیشه root است؛ روی فایل‌های واقعی سایت (مالک `www`) با Permission denied fail می‌شد — این هم آپلود و هم ذخیره‌ی Monaco را می‌شکست. با نوشتن از طریق `sudo -u www tee` (مثل بقیه‌ی عملیات‌ها) رفع شد.
9. **خرابی دیتای backup پایگاه‌داده** — دستور `mysqldump ... > file 2>&1` باعث می‌شد پیام هشدار deprecation (روی stderr) داخل خود فایل SQL نوشته بشه و dump را خراب کند. `2>&1` حذف شد (stderr از قبل جدا capture می‌شود).

## 🔧 مشکل MySQL این ماشین — رفع کامل

علت اصلی fail شدن‌های اولیه‌ی provisioning: `innodb_force_recovery=6` در `/etc/my.cnf` (طبق گفته‌ی کاربر، بعد از یک corruption قدیمی به‌صورت دائم گذاشته شده بود) + یک uid اشتباه در پروسه‌ی mysqld. یک منبع سردرگمی جانبی هم پیدا شد: یک container docker کاملاً بی‌ربط (`atlas-wordpress-db-dev`) هم یک process به اسم `mariadbd` دارد که در `ps aux` سطح میزبان دیده می‌شود — این هیچ ربطی به aaPanel نداشت و صرفاً باعث گمراهی اولیه شد.

اقدامات انجام‌شده:
- datadir قدیمی به `/www/server/data.corrupt-backup-20260726` منتقل شد (نه حذف — قابل بازیابی).
- datadir تازه با `mysql_install_db` ساخته شد، `innodb_force_recovery` از کانفیگ حذف شد.
- بعد از این، **نصب واقعی WordPress با `wp_helper.py create-site` موفق شد** (نه فقط CREATE/DROP DATABASE ساده — یک سایت وردپرس کامل با جدول‌های InnoDB واقعی).
- provisioning از طریق خود اپ (`POST /api/sites`) هم تست و تایید شد.

**نتیجه: MySQL این ماشین الان کاملاً سالم است و site provisioning/backup/restore/db-manager روی آن end-to-end کار می‌کنند.**

## 🔲 کار بعدی

### اولویت ۱ — باقی‌مانده‌های شناخته‌شده

- **⚠️ فوری: مهاجرت دامنه production از `panel.aatilis.ir` به `panel.uzify.ir`** — `panel.aatilis.ir` به‌طور کامل از aaPanel پاک شد (چون هرگز به‌عنوان site واقعی در دیتابیس aaPanel ثبت نشده بود، فقط یک vhost دستی بود). جزئیات کامل و چک‌لیست در [`../onboarding-uzify/tasks/TASKS.md`](../onboarding-uzify/tasks/TASKS.md) (UZ-01).
- **AAT-01 (باقی‌مانده)** — فیچر اعلان‌ها/کلیدهای API (نیاز به مدل جدید). تاریخچه‌ی پرداخت انجام شد (`/api/user-management/account/billing-history` + کارت در `billing/basic`).
- **AAT-09 (باقی‌مانده)** — routeهای فیزیکی دموی حذف‌شده از منو هنوز در filesystem هستند.
- **retention policy برای backup** — پیاده نشده؛ الان backupها برای همیشه می‌مانند.
- **SSH user برای production** — کاربر SSH باید `root` باشد یا sudoers محدود به `btpython`/`tee`/`mysqldump`/`mysql` داشته باشد؛ در `.env.production.example` مستند شده.
- **bucket واقعی MinIO/S3** — باید از قبل در production ساخته شده باشد (backup service خودش نمی‌سازدش).

### اولویت ۲ — استانداردهای monorepo و UI

- تاریخ جلالی باقی‌مانده در `components/sites/site-card.tsx`, `dashboard/sites/[id]/page.tsx`.
- Toolbar duplication (دو مسیر لوکال).
- Local UI components audit (`datefield.tsx`, `scrollspy.tsx`).
- i18n completeness در auth/user-management.

### اولویت ۳ — integration hardening

- Zibal end-to-end در محیط واقعی production.
- WooCommerce subscription mapping.
- IranServer lifecycle (تمدید، DNS wizard).
- Monitoring package هنوز placeholder است.

### اولویت ۴ — کیفیت و verification

- `pnpm typecheck` ✅، `pnpm lint` ✅ (۰ خطا)، `pnpm build` ✅ — همه پس از تمام تغییرات این session دوباره تایید شدند.
- smoke test مرورگر انجام‌شده: auth، سایدبار/هدر، ۳ صفحه‌ی account، همه‌ی عملیات فایل‌منیجر، site creation کامل (شامل نصب واقعی WP)، backup/restore کامل (FILES و DATABASE)، db-manager، و کل جریان با یک کاربر USER واقعی. باقی‌مانده: domains، marketplace payment، sms، user-management admin pages.
- مستندسازی نتیجه‌ی تست‌ها در `deployment/CHECKLIST.md` باید تکمیل شود.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۵/۰۵
