# Aatilis Panel — Tasks

> منبع فعال sessionهای بعدی. آخرین sync: ۱۴۰۵/۰۵/۰۵، در برابر `apps/aatilis-panel`.

## Context

Aatilis Panel از `/home/saeed/projects/panel` به Atlas Platform منتقل شده بود؛ بعد از تایید کامل بودن migration (همه‌ی API routeها، صفحات، پکیج‌های مشترک) پروژه مبدا حذف شد. نسخه monorepo تنها منبع اجراست.

## وضعیت فعلی

- **App**: `apps/aatilis-panel`
- **Dev URL**: `http://localhost:3005`
- **Prod profile**: `docker-compose.prod.yml --profile aatilis-panel`
- **Prod port**: `127.0.0.1:3016`
- **Database**: `aatilis_db`
- **Prisma client**: `@prisma/aatilis-client`
- **Canonical schema**: `packages/core/database/prisma/aatilis/schema.prisma`
- **Admin seed**: `packages/core/database/prisma/aatilis/seed.ts`

## ✅ انجام‌شده

- [x] انتقال پروژه به `apps/aatilis-panel`
- [x] workspace config برای `packages/aatilis/*`
- [x] Prisma schema canonical + secondary copy
- [x] Prisma 7 config (`prisma.config.aatilis.ts`) و generate script
- [x] migrationهای `init` و `zibal_payment_fields`
- [x] dev Docker service روی port 3005
- [x] production compose profile روی port 3016
- [x] production Docker/entrypoint migration support
- [x] `/api/health`
- [x] NextAuth credentials/JWT، middleware، auth pages
- [x] seed ادمین
- [x] hydration fix برای i18n provider
- [x] `.env.example` هم‌راستا با envهای واقعی app
- [x] aaPanel package واقعی (`@aatilis/aapanel`)
- [x] IranServer package واقعی (`@aatilis/iranserver`)
- [x] Zibal package + `request/verify` routes
- [x] WooCommerce signature package + webhook route
- [x] SMS route با ارسال واقعی از `sendSMS`
- [x] dashboard overview API
- [x] sites/domains/marketplace/user-management API skeletons and pages
- [x] file manager backend routes
- [x] رفع باگ layout duplicate — `app/(protected)/layout.tsx` به `layouts/main/` کانونیک وصل شد؛ کپی stale زیر `app/components/` (۱۴۴ فایل) حذف شد
- [x] پاک‌سازی sidebar/header از دموی Metronic (بخشی از AAT-09، پایین را ببینید)
- [x] `account/home/user-profile`, `account/security/overview`, `account/billing/basic` واقعی شدند (بخشی از AAT-01، پایین را ببینید)
- [x] رفع باگ ۴۰۴ لینک «فایل منیجر» در منو (`/dashboard/file-manager` → `/file-manager`)
- [x] File manager با سرور SSH واقعی end-to-end تست شد (AAT-02، پایین را ببینید)
- [x] `lib/site-provision.ts` — provisioning واقعی WordPress از طریق aaPanel `wp_helper.py` روی SSH (AAT-03، پایین را ببینید)
- [x] `services/backup-service.ts` — backup/restore واقعی با tar/mysqldump/SFTP/MinIO (AAT-04، پایین را ببینید)
- [x] migration `add_site_failed_status` — enum `SiteStatus` مقدار `FAILED` گرفت
- [x] `pnpm lint` و `pnpm build` هم پاک/موفق تایید شدند (علاوه بر typecheck)

## 🔴 اولویت ۱ — taskهای session بعدی

### AAT-01 — Account routes audit/productization (بخشی انجام شد)

**چرا:** routeهای account در monorepo زیادتر از مبدا شده‌اند، ولی بخش مهمی هنوز Metronic demo است.

**Scope پیشنهادی:**

- `apps/aatilis-panel/app/(protected)/account/home/page.tsx`
- `apps/aatilis-panel/app/(protected)/account/billing/page.tsx`
- `apps/aatilis-panel/app/(protected)/account/security/page.tsx`
- ~~`apps/aatilis-panel/app/(protected)/account/notifications/page.tsx`~~ — از منو حذف شد، نیاز به مدل/API جدید دارد (پایین)
- ~~`apps/aatilis-panel/app/(protected)/account/api-keys/page.tsx`~~ — از منو حذف شد، نیاز به مدل/API جدید دارد (پایین)
- `apps/aatilis-panel/config/menu.config.ts`

**Checklist:**

- [x] تعیین routeهای محصولی در برابر routeهای demo — سه‌تای واقعی نگه داشته شدند: `home/user-profile`, `security/overview`, `billing/basic`
- [x] حذف route demo از منوی محصول — کل بخش‌های Public Profile/Network/Store/Template و «کلیدهای API»/«اعلان‌ها» از منو حذف شدند
- [x] اتصال profile/security به API واقعی موجود — `POST /api/user-management/account/profile` و `POST /api/auth/change-password-account` (تست end-to-end با ذخیره‌ی واقعی در DB)
- [x] اتصال billing به داده‌ی واقعی — کارت پلن/مصرف از مدل `Subscription`
- [x] فارسی‌سازی پیام‌ها و placeholderهای routeهای محصولی — هر سه صفحه فارسی و RTL
- [x] تست role USER — با یک کاربر واقعی و یک سایت واقعی اختصاص‌داده‌شده تست شد
- [x] **تاریخچه‌ی پرداخت/فاکتور در billing** — `GET /api/user-management/account/billing-history` (self-scoped، ترکیب `PluginPurchase`+`DesignOrder`) اضافه شد؛ کارت «تاریخچه پرداخت» در `account/billing/basic/content.tsx` (هم در حالت بدون پلن فعال هم با پلن فعال) نمایش داده می‌شود. با داده‌ی تست end-to-end (populated + empty state) تایید شد.
- [ ] **باقی‌مانده:** «اعلان‌ها» و «کلیدهای API» — فیچر جدید (schema+migration+API+UI)، نه صرفاً واقعی‌سازی دمو
- [ ] **باقی‌مانده:** routeهای فیزیکی دموی بی‌ربط زیر `account/*` (`members/*`, `integrations`, `invite-a-friend`, `appearance`, `activity`) هنوز در filesystem هستند، فقط از منو حذف شدند — تصمیم حذف/نگه‌داری باز است

### AAT-02 — File manager end-to-end verification (کاملاً انجام شد)

**چرا:** backend تقریباً کامل است، اما frontend در مستندات مبدا "In Progress" بود و هنوز smoke test monorepo ثبت نشده است.

**Checklist:**

- [x] list/read/navigate با serverId واقعی
- [x] mkdir/create — هم مسیر موفق هم fail واقعی با permission denied
- [x] delete
- [x] rename — تست شد، فایل واقعی روی دیسک rename شد
- [x] chmod — تست شد، permission واقعی عوض شد
- [x] download — تست شد (200 OK + browser download handoff)
- [x] copy — **یک باگ منطقی پیدا و رفع شد** (مسیر مقصد همیشه به‌اشتباه با basename تودرتو می‌شد) + **یک باگ stale-closure پیدا و رفع شد** (`useMemo` بدون `currentPath` در deps)
- [x] move — تست شد بعد از رفع باگ‌های بالا
- [x] compress — تست شد روی یک سایت واقعی (www-owned)، آرشیو واقعی ساخته شد
- [x] extract — تست شد، فایل واقعی استخراج شد
- [x] upload — **باگ واقعی پیدا و رفع شد**: `writeFile` مستقیم با SFTP (کاربر SSH) می‌نوشت، روی فایل‌های www-owned fail می‌شد؛ به `sudo -u www tee` تغییر کرد
- [x] Monaco edit+save — **دو باگ پیدا و رفع شد**: (۱) ادیتور ۴٫۷۵px بود (باگ layout)، (۲) همان باگ `writeFile` بالا
- [x] search — تست شد، نتیجه‌ی واقعی و درست برگشت
- [x] permission errors — پیام خطای واقعی و قابل‌فهم از SSH برمی‌گردد
- [x] **تست با کاربر USER واقعی روی سایت واقعی خودش** — از طریق لینک «فایل‌ها»ی صفحه‌ی سایت (که ۴۰۴ می‌داد، رفع شد)، فایل واقعی وردپرس باز/ویرایش/ذخیره شد
- [ ] path traversal — تست امنیتی مشخص انجام نشده
- [ ] نتیجه تست در `features/MODULES.md` ثبت نشده

### AAT-03 — Site provisioning flow (کاملاً انجام و تست شد)

**چرا:** `POST /api/sites` قبلاً فقط رکورد DB با status `PENDING` می‌ساخت.

**پیاده‌سازی:**

- `apps/aatilis-panel/lib/site-provision.ts` (جدید) — provisioning واقعی از طریق aaPanel's own `wordpress_deploy` agent skill (`wp_helper.py`) روی SSH، نه پیاده‌سازی موازی خام API
- `apps/aatilis-panel/app/api/sites/route.ts` — به‌روزرسانی شد تا واقعاً provision کند

**Checklist:**

- [x] تصمیم معماری: provision synchronous در همان POST (نه job جدا) — چون aaPanel's own script این کار را می‌کند
- [x] اتصال create به WP install واقعی — از طریق SSH + `wp_helper.py create-site`
- [x] ذخیره aaPanelSiteId/aaPanelSiteName واقعی (placeholder یکتا تا provisioning تمام شود، بعد overwrite)
- [x] نمایش وضعیت provisioning و خطا — status `ACTIVE`/`FAILED`، پیام خطای واقعی در response
- [x] رفع باگ placeholder غیر-یکتا (`aaPanelSiteId: ''` قبلاً باعث fail شدن دومین site می‌شد)
- [x] نصب واقعی WordPress — بعد از رفع کامل مشکل MySQL این ماشین (ROADMAP.md)، `POST /api/sites` واقعی تست شد: سایت با WordPress واقعی، ۳ پست پیش‌فرض، ۱ کاربر ادمین، credential واقعی دیتابیس ساخته شد
- [x] رفع باگ **credential دیتابیس واقعی ذخیره نمی‌شد** — `create-site` فقط اسم دیتابیس را برمی‌گرداند نه یوزر/پسورد واقعی؛ یک فراخوانی `site-info` اضافه شد تا credential واقعی گرفته و ذخیره شود (بدونش backup/restore و db-manager کار نمی‌کردند)
- [ ] redirect به detail و نمایش credential امن در UI (فعلاً فقط در response API برمی‌گردد)
- [ ] تست plan limit برای USER واقعی

### AAT-04 — Backup/restore real implementation (پیاده‌سازی شد و تست شد)

**چرا:** route فعلی backup رکورد با path فرضی و size صفر می‌ساخت.

**پیاده‌سازی:**

- `apps/aatilis-panel/services/backup-service.ts` (جدید) — `createBackup`/`restoreBackup` واقعی با SSH (`tar`/`mysqldump`/`mysql`)، SFTP (خواندن/نوشتن Buffer)، و MinIO/S3
- `apps/aatilis-panel/app/api/backups/route.ts`, `app/api/backups/restore/route.ts` — به‌روزرسانی شدند

**Checklist:**

- [x] create backup واقعی فایل (`tar`) — تست end-to-end با یک سایت واقعی، آرشیو در MinIO تایید شد
- [x] create backup واقعی DB (`mysqldump`) — **باگ واقعی پیدا و رفع شد**: `2>&1` باعث می‌شد هشدار deprecation داخل خود فایل SQL نوشته بشه و dump خراب بشه؛ بعد از رفع، backup واقعی از دیتابیس یک سایت واقعی (با credential واقعی) تست شد
- [x] upload به MinIO — تست شد
- [x] update size/status — واقعی
- [x] restore واقعی نوع FILES — تست شد؛ `tar -x` روی مسیر www-owned به محدودیت permission برخورد (چون کاربر SSH مالک نیست) — در production با SSH_USER=root این مشکل نیست
- [x] restore واقعی نوع DATABASE — **کاملاً تست شد**: backup گرفته شد، restore شد، و محتوای دیتابیس (تعداد پست/کاربر وردپرس) بعد از restore صحیح تایید شد
- [x] **تست با کاربر USER واقعی روی دیتابیس سایت واقعی خودش** — backup و restore هر دو از طریق API با session این کاربر تست شدند
- [ ] retention policy — پیاده نشده
- [ ] خطاهای partially failed — مدیریت خطای پایه هست، سناریوهای پیچیده‌ی partial-failure تست نشده

### AAT-05 — Admin-only menu visibility (انجام شد)

**چرا:** middleware/API کافی نیست؛ آیتم‌های admin نباید برای USER در menu render شوند.

**Scope پیشنهادی:**

- `apps/aatilis-panel/config/menu.config.ts`
- `apps/aatilis-panel/layouts/main/components/sidebar-menu.tsx`
- `apps/aatilis-panel/lib/authz.ts`

**Checklist:**

- [x] مدل role/permission برای menu item — فیلد `adminOnly?: boolean` در `MenuItem` (از قبل تعریف شده بود، هیچ آیتمی استفاده نمی‌کرد)
- [x] مخفی‌سازی admin items برای USER — «مدیریت کاربران» با `adminOnly: true` علامت خورد؛ فیلتر موجود در `sidebar-menu.tsx` الان واقعاً اعمال می‌شود
- [x] حفظ active state — بدون تغییر در منطق active
- [ ] تست route مستقیم با middleware/API با یک کاربر USER واقعی (فقط با ADMIN seed تست شده)

## 🟠 اولویت ۲ — استانداردسازی monorepo/UI

### AAT-06 — Jalali date cleanup

- [ ] `components/sites/site-card.tsx`: حذف `date-fns-jalali`/`toLocaleDateString`
- [ ] `dashboard/sites/[id]/page.tsx`: جایگزینی `toLocaleString`/`toLocaleDateString`
- [ ] `dashboard/overview` ماه‌های نمودار: تصمیم فارسی/جلالی با `@atlas/persian-date`
- [ ] grep نهایی: `rg "toLocaleDateString|toLocaleString|date-fns" apps/aatilis-panel`

### AAT-07 — Toolbar consolidation

- [ ] inventory دقیق importهای `layouts/main/components/toolbar` و `partials/common/toolbar`
- [ ] طراحی API لازم در `@atlas/ui`
- [ ] مهاجرت تدریجی routeهای محصولی، نه همه demo routes در یک تغییر پرریسک
- [ ] تست desktop/mobile بعد از هر batch

### AAT-08 — Local UI components policy

- [ ] تعیین تکلیف `components/ui/datefield.tsx`
- [ ] تعیین تکلیف `components/ui/scrollspy.tsx`
- [ ] اگر shared هستند انتقال به `@atlas/ui`
- [ ] اگر app-specific هستند مستند کردن در `architecture/OVERVIEW.md`

### AAT-09 — Demo route/menu separation (بخشی انجام شد)

- [x] مشخص کردن routeهای demo: `public-profile`, `network`, `store-client`, `store-admin`, بخش زیادی از `account/*`
- [x] منوی product-first برای production — `MENU_SIDEBAR` الان فقط «مدیریت هاست»، «حساب کاربری» (۳ صفحه‌ی واقعی)، «مدیریت کاربران» دارد
- [x] حذف کامپوننت‌های مرده‌ی دمو — `mega-menu.tsx`, `mega-menu-mobile.tsx`, `partials/mega-menu/*` (فقط توسط دمو استفاده می‌شدند) حذف شدند
- [ ] **باقی‌مانده:** routeهای فیزیکی دمو (`app/(protected)/public-profile/*`, `network/*`, `store-client/*`, `store-admin/*` و زیرصفحه‌های حذف‌شده از `account/*`) هنوز در filesystem هستند و با URL مستقیم قابل دسترسی‌اند — تصمیم حذف کامل یا نگه‌داری به‌عنوان مرجع باز است

## 🟡 اولویت ۳ — integration hardening

### AAT-10 — Zibal real flow

- [ ] تست sandbox/real merchant
- [ ] callback production URL
- [ ] success/failure UI اختصاصی
- [ ] idempotency verify
- [ ] ثبت activity/payment log کافی

### AAT-11 — WooCommerce subscription mapping

- [ ] mapping SKU/product_id به plan
- [ ] ایجاد یا تمدید `Subscription`
- [ ] idempotency بر اساس `wooOrderId`
- [ ] welcome email/SMS در صورت نیاز
- [ ] handling status changes/cancel/refund

### AAT-12 — Domain lifecycle

- [ ] inquiry/status polling برای IranServer trackId
- [ ] renew
- [ ] DNS management/migration wizard
- [ ] تصمیم IranServer در برابر ArvanCloud

### AAT-13 — Monitoring package

- [ ] بررسی routeهای monitoring فعلی
- [ ] انتقال منطق reusable به `@aatilis/monitoring`
- [ ] تست CPU/RAM/Disk و per-site disk

### AAT-14 — Server hardening/security dashboard (پلن آماده، پیاده نشده)

**چرا:** یک incident امنیتی واقعی روی سرور `mail.aatilis.ir` (چند سایت وردپرسی هک‌شده) منجر به یک اسکریپت شبانه‌ی سخت‌سازی/sync/auto-update شد (`/www/scripts/nightly_wp_hardening.py`، مخزن `aatilis_ops`) که فقط از طریق SSH دستی قابل دیدن/کنترله. باید در پنل هم قابل مشاهده، گزارش‌گیری، و اجرای دستی باشه — از جمله یک سوییچ فوری برای «حالت قطعی اینترنت/تحریم» (بلاک دامنه‌های wp.com که سرعت wp-admin رو می‌خوره).

**پلن کامل:** [`features/SERVER_HARDENING.md`](../features/SERVER_HARDENING.md) — معماری، مدل Prisma پیشنهادی، API routeها، UI، و فازبندی (۳ فاز) اونجا نوشته شده.

**پیش‌نیاز خارج از این مخزن:** دو تغییر کوچک روی خود اسکریپت (`hardening-status.json` + آرگومان `--site=`) در مخزن `aatilis_ops` باید قبل از فاز ۱ اضافه بشه — بدون اون‌ها پنل چیزی برای خوندن نداره.

- [ ] فاز ۱: `hardening-status.json` + `--site=` روی اسکریپت، `GET /api/servers/[id]/hardening`، کارت وضعیت در UI (فقط خواندن)
- [ ] فاز ۲: سوییچ «حالت قطعی اینترنت» (global سرور + override تک‌سایت)
- [ ] فاز ۳: دکمه‌ی اجرای دستی (کامل/تک‌سایت) + تاریخچه‌ی کامل `HardeningRun` — نیاز به background job چون یک اجرای کامل ~۲۰ دقیقه طول می‌کشه

## Verification Commands

```bash
pnpm --filter @atlas/database db:generate:aatilis
pnpm --filter @atlas/aatilis-panel typecheck
pnpm --filter @atlas/aatilis-panel lint
pnpm dev:aatilis
```

برای production:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production --profile aatilis-panel up -d
curl -f http://127.0.0.1:3016/api/health
```
