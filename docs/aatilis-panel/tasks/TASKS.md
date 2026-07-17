# Aatilis Panel Migration - Phase 3 Continuation

## Context
پروژه Aatilis Panel از `/home/saeed/projects/panel` به Atlas Platform monorepo
منتقل شده است.

## Completed Phases
- ✅ **Phase 1**: Setup Infrastructure (1111 files migrated, 5 workspace
packages created)
- ✅ **Phase 2**: Build & Configuration (18 database models, Docker running on
port 3005)

## Current Status
- **App Location**: `apps/aatilis-panel/`
- **Database**: `aatilis_db` (18 tables, واقعاً ساخته و migrate شد در فاز ۳ — قبلاً فقط ادعا شده بود، وجود نداشت)
- **Prisma Client**: `@prisma/aatilis-client`
- **Docker Container**: `atlas-aatilis-panel-dev` (Running)
- **URL**: http://localhost:3005 — signin/dashboard/signout تست شد و کار می‌کند
- **Admin seed**: `admin@aatilis.ir` (`packages/core/database/prisma/aatilis/seed.ts`)
- **No errors in logs**, hydration bug در `providers/i18n-provider.tsx` رفع شد

## Completed Phases (به‌روزرسانی)
- ✅ **Phase 3 (بخشی)**: Auth + env + hydration fix + i18next version bump — جزئیات کامل: [`docs/aatilis-panel/migration/PHASE_03_SUMMARY.md`](../migration/PHASE_03_SUMMARY.md)
- ✅ **Zibal / SMS.ir / WooCommerce webhook**: پیاده‌سازی شد (پایین رو ببین) — بررسی کامل UI routes و Dockerfile production هنوز باز هستن.

## Documentation
Read these files first:
1. `docs/aatilis-panel/migration/OVERVIEW.md` - کلیت پروژه
2. `docs/aatilis-panel/migration/PHASE_01_SUMMARY.md` - فاز ۱
3. `docs/aatilis-panel/migration/PHASE_02_SUMMARY.md` - فاز ۲
4. `docs/etebar/` - الگوی مرجع برای پیاده‌سازی
5. `docs/core/AGENT_TEMPLATE.md` - قوانین UI و Metronic

## Next Tasks (باقی‌مانده از فاز ۳ + بعد)
1. ✅ ~~Zibal / SMS.ir / WooCommerce webhook~~ — پیاده‌سازی شد:
   - **Zibal**: `@aatilis/zibal` (الگو مشترک با `apps/etebar/lib/zibal.ts`) + `app/api/payment/zibal/{request,verify}` — روی `PluginPurchase`/`DesignOrder` کار می‌کنه (فیلدهای `zarinpalRef/zarinpalTrack` به `zibalTrackId/zibalRefNumber` تغییر نام دادن، migration `zibal_payment_fields`). با merchant sandbox رسمی `zibal` تست end-to-end شد (request واقعی trackId/paymentUrl گرفت، verify واقعی unpaid رو درست تشخیص داد).
   - **SMS.ir**: به‌جای پکیج تکراری `@aatilis/sms` (که فقط placeholder بود و هیچ‌جا import نمی‌شد)، از پکیج مشترک موجود `@atlas/sms` استفاده شد (همون که etebar/payroll ازش استفاده می‌کنن) — `lib/sms-config.ts` + `lib/sms.ts` اضافه شد، `app/api/sms/route.ts` الان واقعاً پیامک می‌فرسته و `SMSLog` رو آپدیت می‌کنه. پکیج `@aatilis/sms` حذف شد (DRY).
   - **WooCommerce webhook**: پکیج جدید `@aatilis/woocommerce` (تایید امضای HMAC-SHA256 base64 روی raw body، طبق مستندات رسمی WooCommerce) + `app/api/webhooks/woocommerce/route.ts` — `User.wooOrderId` رو لینک می‌کنه و با `systemLog` ثبت می‌کنه.

2. **بررسی کامل UI routes (فاز ۴)** — در حال انجام. تا الان بررسی/اصلاح شده: `dashboard/sites` (پاس قبلی)، `dashboard/{domains,marketplace,sms,settings,db-manager}`, `file-manager`, `user-management/*` (commits `3a9ef4b1`, `53d4e0b5`). باقی‌مانده: `account/home/*` (پروفایل واقعی)، صفحات `(auth)/*`. صفحات دموی خالص Metronic (public-profile/network/store-admin/store-client/dark-sidebar/i18n-test) عمداً بررسی نمی‌شن. یک بدهی معماری بزرگ پیدا شد ولی رفع نشد: تکرار سه‌گانه‌ی `Toolbar` به‌جای `@atlas/ui` در ~۷۰ فایل — جزئیات در `docs/aatilis-panel/ROADMAP.md`.

3. ✅ ~~Dockerfile/دیپلوی production~~ — `docker-compose.prod.yml` (سرویس `aatilis-panel`، پورت ۳۰۱۶)، `docker/prod/Dockerfile` (Prisma generate + config copy که قبلاً کلاً جا افتاده بود)، `entrypoint.sh`, `docker-bake.hcl`, `turbo-build.sh`, `deploy.sh`, `init-databases.sh`, `.env.production.example` همه آپدیت شدن.

4. ✅ ~~معماری @aatilis/\* packages~~ — منطق aaPanel (`aapanel-client.ts`) و IranServer (`iranserver.ts`) از لوکال اپ به `@aatilis/aapanel` و `@aatilis/iranserver` منتقل شدن (بدون تغییر رفتار)، طبق Rule 0 در `AGENT_TEMPLATE.md`. IranServer فعلاً فقط منتقل شده — پیاده‌سازی کامل ثبت دامنه فعلاً در اولویت نیست (احتمال مهاجرت به آروان‌کلود).

## Important Notes
- همیشه از etebar به عنوان الگو استفاده کن
- Metronic UI را حفظ کن (قوانین در `docs/core/AGENT_TEMPLATE.md`)
- Docker containers بالا هستند، دسترسی کامل داری
- تمام تغییرات را مستند کن در `docs/aatilis-panel/migration/
PHASE_03_SUMMARY.md`

## Commands
```bash
# View logs
docker logs -f atlas-aatilis-panel-dev

# Database (migration واقعی، نه فقط db push — به docs/core/DATABASE_MIGRATIONS.md مراجعه کن)
export AATILIS_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/aatilis_db"
pnpm --filter @atlas/database db:migrate:aatilis --name <change_name>
pnpm --filter @atlas/database db:seed:aatilis

# TypeScript check
cd apps/aatilis-panel && npx tsc --noEmit
```
