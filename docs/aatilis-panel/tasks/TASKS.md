# Aatilis Panel — Tasks

> منبع فعال sessionهای بعدی. آخرین sync: ۱۴۰۵/۰۴/۲۸، در برابر `apps/aatilis-panel` و `/home/saeed/projects/panel`.

## Context

Aatilis Panel از `/home/saeed/projects/panel` به Atlas Platform منتقل شده است. پروژه مبدا هنوز برای مقایسه مفید است، اما نسخه monorepo منبع اجراست و در چند بخش از مبدا جلوتر است.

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

## 🔴 اولویت ۱ — taskهای session بعدی

### AAT-01 — Account routes audit/productization

**چرا:** routeهای account در monorepo زیادتر از مبدا شده‌اند، ولی بخش مهمی هنوز Metronic demo است.

**Scope پیشنهادی:**

- `apps/aatilis-panel/app/(protected)/account/home/page.tsx`
- `apps/aatilis-panel/app/(protected)/account/billing/page.tsx`
- `apps/aatilis-panel/app/(protected)/account/security/page.tsx`
- `apps/aatilis-panel/app/(protected)/account/notifications/page.tsx`
- `apps/aatilis-panel/app/(protected)/account/api-keys/page.tsx`
- `apps/aatilis-panel/config/menu.config.ts`

**Checklist:**

- [ ] تعیین routeهای محصولی در برابر routeهای demo
- [ ] حذف route demo از منوی محصول یا مخفی‌سازی پشت گروه template/demo
- [ ] اتصال profile/billing/security به API واقعی موجود
- [ ] فارسی‌سازی پیام‌ها و placeholderهای routeهای محصولی
- [ ] تست role USER و ADMIN

### AAT-02 — File manager end-to-end verification

**چرا:** backend تقریباً کامل است، اما frontend در مستندات مبدا "In Progress" بود و هنوز smoke test monorepo ثبت نشده است.

**Scope پیشنهادی:**

- `apps/aatilis-panel/app/(protected)/file-manager/page.tsx`
- `apps/aatilis-panel/hooks/useFileManager.ts`
- `apps/aatilis-panel/components/file-manager/*`
- `apps/aatilis-panel/app/api/files/**/route.ts`
- `apps/aatilis-panel/lib/file-manager/**`

**Checklist:**

- [ ] list/read/write با serverId واقعی
- [ ] upload/download
- [ ] mkdir/create/rename/delete
- [ ] copy/move/chmod
- [ ] compress/extract/search
- [ ] path traversal و permission errors
- [ ] loading/error/empty states
- [ ] نتیجه تست در `features/MODULES.md` و `deployment/CHECKLIST.md`

### AAT-03 — Site provisioning flow

**چرا:** `POST /api/sites` الان رکورد DB می‌سازد، اما نصب واقعی WordPress/aaPanel و نمایش credential در checklist مبدا باز بود.

**Scope پیشنهادی:**

- `apps/aatilis-panel/app/api/sites/route.ts`
- `apps/aatilis-panel/app/api/sites/sync/route.ts`
- `apps/aatilis-panel/lib/site-sync.ts`
- `packages/aatilis/aapanel/src/index.ts`
- `apps/aatilis-panel/app/(protected)/dashboard/sites/new/page.tsx`
- `apps/aatilis-panel/app/(protected)/dashboard/sites/[id]/page.tsx`

**Checklist:**

- [ ] تصمیم معماری: provision sync در POST یا job/status جدا
- [ ] اتصال create به aaPanel/WP install یا مستندسازی عمداً async بودن
- [ ] ذخیره aaPanelSiteId/aaPanelSiteName واقعی
- [ ] نمایش وضعیت provisioning و خطا
- [ ] redirect به detail و نمایش credential امن
- [ ] تست plan limit برای USER

### AAT-04 — Backup/restore real implementation

**چرا:** route فعلی backup رکورد با path فرضی و size صفر می‌سازد.

**Scope پیشنهادی:**

- `apps/aatilis-panel/app/api/backups/route.ts`
- `apps/aatilis-panel/app/api/backups/restore/route.ts`
- `apps/aatilis-panel/services/backup-service.ts`
- `apps/aatilis-panel/lib/storage.ts`
- `apps/aatilis-panel/lib/s3-client.ts`

**Checklist:**

- [ ] create backup واقعی فایل/DB
- [ ] upload به MinIO یا storage مقصد
- [ ] update size/status
- [ ] restore واقعی با ownership check
- [ ] retention policy
- [ ] خطاهای partially failed

### AAT-05 — Admin-only menu visibility

**چرا:** middleware/API کافی نیست؛ آیتم‌های admin نباید برای USER در menu render شوند.

**Scope پیشنهادی:**

- `apps/aatilis-panel/config/menu.config.ts`
- `apps/aatilis-panel/layouts/main/components/sidebar-menu.tsx`
- `apps/aatilis-panel/lib/authz.ts`

**Checklist:**

- [ ] مدل role/permission برای menu item
- [ ] مخفی‌سازی admin items برای USER
- [ ] حفظ active state
- [ ] تست route مستقیم با middleware/API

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

### AAT-09 — Demo route/menu separation

- [ ] مشخص کردن routeهای demo: `public-profile`, `network`, `store-client`, بخش زیادی از `account/*`
- [ ] منوی product-first برای production
- [ ] نگه‌داشتن demoها فقط در گروه Template یا حذف از sidebar production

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
