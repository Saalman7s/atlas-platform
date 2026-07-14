# Aatilis Panel — نقشه‌راه (Roadmap)

> منبع اصلی وضعیت: [`tasks/TASKS.md`](./tasks/TASKS.md). این اپ **قابل build و ساختاراً یکپارچه‌شده** است، ولی هنوز از نظر فیچر/production کامل نیست — فاز ۳ در حال انجام است ([`migration/PHASE_03_SUMMARY.md`](./migration/PHASE_03_SUMMARY.md))؛ Zibal/SMS.ir/WooCommerce webhook پیاده‌سازی شدند، دیپلوی production هنوز بلوکر اصلی باقی‌مانده است.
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

## 🔲 کار بعدی

### اولویت ۱ — بلوکر production
- **بررسی کامل route/component های UI** — این پاس فقط `dashboard/sites` رو عمیق چک کرد؛ بقیه‌ی routeهای Metronic و responsive/dark-mode هنوز نیاز به بازبینی کامل دارند.
- **Dockerfile/دیپلوی production** — build ایمیج production و یکپارچه‌سازی با `docker-compose.prod.yml` هنوز انجام نشده.
- **IranServer** — فایل منتقل شد ولی پیاده‌سازی کامل ثبت/تمدید دامنه فعلاً در اولویت نیست؛ احتمال مهاجرت پلتفرم دامنه به آروان‌کلود مطرح است.

### اولویت ۳ — بدهی مستندات
- ایجاد `architecture/`, `deployment/`, `features/` مطابق ساختار سایر اپ‌ها (طبق هشدار `INDEX.md`).
- بررسی جداگانه‌ی near-duplicate بودن `app/components/layouts` در برابر `layouts/` و `app/components/partials` در برابر `partials/` (تأیید شده در `UI_CONSOLIDATION_PLAN.md`، ولی حذف نشده — نیاز به بررسی فایل‌به‌فایل جدا).

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۴/۲۴
