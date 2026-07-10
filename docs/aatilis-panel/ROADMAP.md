# Aatilis Panel — نقشه‌راه (Roadmap)

> منبع اصلی وضعیت: [`tasks/TASKS.md`](./tasks/TASKS.md). این اپ **قابل build و ساختاراً یکپارچه‌شده** است، ولی هنوز از نظر فیچر/production کامل نیست — فاز ۳ (auth، env، تست API) و دیپلوی production بلوکرهای اصلی‌اند.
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

## 🔲 کار بعدی

### اولویت ۱ — بلوکر production (فاز ۳)
- **راه‌اندازی Authentication** — پیکربندی NextAuth، اسکریپت seed کاربر ادمین، تست کامل جریان لاگین
- **Environment Variables** — `.env.example` ناقص؛ تنظیمات production انجام نشده
- **تست یکپارچگی API** — کلاینت‌های aaPanel، IranServer، Zibal، SMS.ir بعد از migration تست نشده‌اند
- **بررسی route/component های UI** — تست routeهای Metronic و responsive/dark-mode هنوز انجام نشده
- **Dockerfile/دیپلوی production** — build ایمیج production و یکپارچه‌سازی با `docker-compose.prod.yml` هنوز انجام نشده

### اولویت ۲ — گپ فنی مهم (شناخته‌شده، اثر خاموش/بی‌صدا دارد)
- **نسخه‌ی i18next یک major عقب‌تره** (`react-i18next ^15.5.3`/`i18next ^25.2.1` در برابر `^17.0.7`/`^26.0.10` بقیه‌ی اپ‌ها). چون `@atlas/ui` این‌ها رو peerDependency اعلام کرده، این اپ instance فیزیکی جدا resolve می‌کنه و `useTranslation()` داخل کامپوننت‌های `@atlas/ui` Context مربوط به `I18nextProvider` این اپ رو نمی‌بینه — کرش نمی‌کنه ولی فارسی هم نشون نمی‌ده (fallback امن به انگلیسی). **اقدام:** آپدیت dependencyهای i18next این اپ به نسخه‌ی مشترک. جزئیات در [`../core/migration/UI_CONSOLIDATION_PLAN.md`](../core/migration/UI_CONSOLIDATION_PLAN.md) بخش «گپ‌های شناخته‌شده».

### اولویت ۳ — بدهی مستندات
- ایجاد `architecture/`, `deployment/`, `features/` مطابق ساختار سایر اپ‌ها (طبق هشدار `INDEX.md`).
- بررسی جداگانه‌ی near-duplicate بودن `app/components/layouts` در برابر `layouts/` و `app/components/partials` در برابر `partials/` (تأیید شده در `UI_CONSOLIDATION_PLAN.md`، ولی حذف نشده — نیاز به بررسی فایل‌به‌فایل جدا).

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۴/۱۸
