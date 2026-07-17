# Aatilis Panel — نقشه‌راه (Roadmap)

> منبع اصلی وضعیت: [`tasks/TASKS.md`](./tasks/TASKS.md). این اپ **قابل build و ساختاراً یکپارچه‌شده** است و از ۱۴۰۵/۰۴/۲۸ **دیپلوی production هم به `docker-compose.prod.yml` وصل شده** (بلوکر اولویت ۱ سابق رفع شد)؛ بازبینی کامل route‌های UI (فاز ۴) در حال انجام است — `dashboard/sites`, `dashboard/{domains,marketplace,sms,settings,db-manager}`, `file-manager`, و `user-management/*` تا الان بررسی و اصلاح شده‌اند.
>
> ⚠️ این اپ کم‌مستندترین اپ پلتفرمه — `architecture/`, `deployment/`, `features/` هنوز ایجاد نشده‌اند (به `INDEX.md` مراجعه کنید).

## ✅ تکمیل‌شده

| بخش | جزئیات |
|---|---|
| زیرساخت و دیتابیس (فاز ۱–۲ migration) | ۱٬۱۱۱ فایل migrate شده؛ ۱۸ مدل Prisma (`servers`, `users`, `subscriptions`, `sites`, `domains`, `backups`, `plugins`, `payments`, `sms_templates`, `activity_logs`, ...)؛ Prisma client (`@aatilis-client`) ساخته شده؛ دیتابیس `aatilis_db` |
| Docker/DevOps | کانتینر `atlas-aatilis-panel-dev` روی پورت ۳۰۰۵، healthy، در `docker-compose.dev.yml` |
| پیکربندی build | Next.js config (TS، Turbopack root)، PostCSS4/Tailwind4 مطابق الگوی etebar، `tsc --noEmit` بدون خطا |
| حذف تکرار UI (فاز ۴ از UI_CONSOLIDATION_PLAN) | ۵۱ فایل `components/ui` + ۳ فایل `common` حذف شد، ۶۲۶+ import به `@atlas/ui` ریدایرکت شد. `container.tsx` عمداً local موند (به `SettingsProvider` وابسته است که در root layout این اپ فعاله) |
| استک UI | Metronic 9.3.4 (Demo1 Layout)، Tailwind 4، React 19 |
| Authentication (فاز ۳) | NextAuth از قبل پیاده‌سازی شده بود؛ دیتابیس `aatilis_db` واقعاً ساخته و migrate شد (قبلاً فقط ادعا شده بود)؛ seed ادمین (`admin@aatilis.ir`) اضافه شد؛ جریان signin/middleware/signout تست شد. جزئیات: [`migration/PHASE_03_SUMMARY.md`](./migration/PHASE_03_SUMMARY.md) |
| رفع باگ Hydration + آپدیت i18next | `providers/i18n-provider.tsx` به الگوی sync-init اثبات‌شده‌ی etebar/mizban تغییر کرد؛ نسخه‌ی i18next/react-i18next با بقیه‌ی اپ‌ها یکی شد (گپ اولویت ۲ سابق) |
| Environment Variables | `.env.example` کامل و با استفاده‌ی واقعی کد هم‌راستا شد؛ چند باگ واقعی env-mismatch رفع شد (`STORAGE_*`→`MINIO_*`, `AAPANEL_WWW_ROOT`→`AAPANEL_WWWROOT`, `AAPANEL_KEY`→`AAPANEL_API_KEY`, `SMTP_PASSWORD`→`SMTP_PASS`) |
| تست یکپارچگی API | aaPanel و IranServer پیاده‌سازی واقعی دارند و به env varهای درست وصل‌اند. |
| Zibal / SMS.ir / WooCommerce webhook | **Zibal**: `@aatilis/zibal` + `app/api/payment/zibal/{request,verify}` روی `PluginPurchase`/`DesignOrder` — با merchant sandbox رسمی `zibal` end-to-end تست شد (request/verify واقعی). **SMS.ir**: به‌جای پکیج تکراری `@aatilis/sms` (حذف شد)، از پکیج مشترک `@atlas/sms` استفاده شد؛ `app/api/sms/route.ts` الان واقعاً پیامک می‌فرسته. **WooCommerce**: `@aatilis/woocommerce` با تایید امضای HMAC-SHA256 (base64) روی مستندات رسمی + `app/api/webhooks/woocommerce/route.ts` |
| معماری @aatilis/\* packages | منطق aaPanel (`aapanel-client.ts`) و IranServer (`iranserver.ts`) از لوکال اپ به `@aatilis/aapanel`/`@aatilis/iranserver` منتقل شد (بدون تغییر رفتار)، مطابق Rule 0 در `AGENT_TEMPLATE.md` |
| Dockerfile/دیپلوی production (۱۴۰۵/۰۴/۲۸) | سرویس `aatilis-panel` (پورت ۳۰۱۶، profile `aatilis-panel`) به `docker-compose.prod.yml` اضافه شد؛ `docker/prod/Dockerfile` حالا Prisma client اپ رو هم generate می‌کنه و `prisma.config.aatilis.ts` رو در ایمیج runner کپی می‌کنه (قبلاً کلاً از این pipeline جا افتاده بود)؛ `docker/prod/entrypoint.sh` مایگریشن پروداکشن رو اجرا می‌کنه؛ `docker-bake.hcl`/`turbo-build.sh`/`deploy.sh`/`init-databases.sh`/`.env.production.example` هم آپدیت شدن. `/api/health` اضافه شد (قبلاً نبود). |
| فاز ۴ — بازبینی route های Hosting Panel (۱۴۰۵/۰۴/۲۸) | `dashboard/settings` دکمه‌ی ذخیره‌اش هیچ API واقعی صدا نمی‌زد (فقط toast موفقیت الکی) — الان به `PATCH /api/user-management/account` وصله. `dashboard/domains` تابع `toJalali` محلی داشت که اسم واقعی `@atlas/persian-date` رو shadow می‌کرد (و اصلاً از این پکیج در کل اپ استفاده نمی‌شد چون از `package.json`/`tsconfig.json` این اپ جا افتاده بود — الان اضافه شد). رنگ‌های هاردکد (`text-gray-*` و…) در `domains`, `marketplace/{plugins,design}`, `sms`, `settings` به design token تبدیل شدن؛ `select`/`textarea` خام در `sms` به کامپوننت `@atlas/ui` تبدیل شد؛ یک کلاس LTR اشتباه (`pl-10`) در `marketplace/plugins` رفع شد. جزئیات کامل commit `3a9ef4b1`. |
| فاز ۴ — بازبینی route های User Management (۱۴۰۵/۰۴/۲۸) | مشکل سیستمیک Rule 7: `lib/helpers.ts#formatDate/formatDateTime` (استفاده‌شده در `user-management/*`, `file-manager`, کارت سایت‌ها) میلادی فرمت می‌کرد (`toLocaleDateString('en-US', ...)`) — الان از `@atlas/persian-date` استفاده می‌کنه. سه فایل `log-list.tsx` تقریباً تکراری (`user-management/logs`, `account/logs`, `users/[id]/logs`) لیبل بازه‌ی تاریخ رو با `date-fns` میلادی می‌ساختن — به `toJalali` تبدیل شدن. جزئیات کامل commit `53d4e0b5`. |

## 🔲 کار بعدی

### اولویت ۱ — تکمیل فاز ۴ (بازبینی route های UI)
- **بقیه‌ی route های واقعی محصول هنوز بررسی نشده‌اند** — `account/home/*` (پروفایل واقعی کاربر، نه دموی Metronic)، صفحات `(auth)/*` (signin/signup/reset-password/change-password). صفحات دموی خالص Metronic (`public-profile`, `network`, `store-admin`, `store-client`, `dark-sidebar`, `i18n-test`) عمداً بررسی نشدن — طبق Rule 2 دست‌نخورده می‌مونن تا وقتی محصول واقعاً بهشون نیاز داشته باشه.
- **تکرار Toolbar — Rule 0 نقض شده در کل اپ**: سه پیاده‌سازی متفاوت از `Toolbar`/`ToolbarHeading` به‌صورت لوکال وجود داره (`layouts/main/components/toolbar.tsx`، `partials/common/toolbar.tsx`، و کپی‌های byte-identical‌شون زیر `app/components/...`) که هیچ‌کدوم از `@atlas/ui` استفاده نمی‌کنن (که خودش `Toolbar`/`ToolbarHeading`/`ToolbarTitle`/`ToolbarActions` رو export می‌کنه). این الگو در **~۷۰ فایل** import می‌شه (اکثراً صفحات دموی Metronic، ولی هم `dashboard/*` و هم `user-management`-adjacent هم توش هستن). طبق Rule 14 راه‌حل درست generic-کردن رفتار «عنوان خودکار از منوی فعال» در `@atlas/ui` است، نه کپی سوم؛ ولی migrate کردن importها در ~۷۰ فایل (اکثراً بی‌ربط به محصول واقعی) با توجه به ریسک و بدون امکان تست مرورگر در این پاس انجام نشد — نیاز به یک پاس جدا و تست دستی کامل داره.
- **IranServer** — فایل منتقل شد ولی پیاده‌سازی کامل ثبت/تمدید دامنه فعلاً در اولویت نیست؛ احتمال مهاجرت پلتفرم دامنه به آروان‌کلود مطرح است.

### اولویت ۳ — بدهی مستندات
- ایجاد `architecture/`, `deployment/`, `features/` مطابق ساختار سایر اپ‌ها (طبق هشدار `INDEX.md`).
- بررسی جداگانه‌ی near-duplicate بودن `app/components/layouts` در برابر `layouts/` و `app/components/partials` در برابر `partials/` (تأیید شده در `UI_CONSOLIDATION_PLAN.md`، ولی حذف نشده — نیاز به بررسی فایل‌به‌فایل جدا؛ همون مشکلی که در بند Toolbar بالا هم دیده می‌شه).

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۴/۲۸
