# Core — فهرست مستندات

مستندات مشترک بین همهٔ اپ‌های Atlas Platform. هر چیزی که به بیش از یک اپ مربوط باشد
باید این‌جا باشد، نه تکراری در `docs/<app>/`.

## 📖 من می‌خواهم…

| … | → |
|---|---|
| **یک اپ جدید بسازم** | [`playbook/NEW_APP.md`](./playbook/NEW_APP.md) |
| **پروژهٔ موجودی را به پلتفرم بیاورم** | [`playbook/MIGRATE_EXISTING.md`](./playbook/MIGRATE_EXISTING.md) |
| **بدانم چه فایل‌هایی برای اپ جدید باید لمس شوند** | [`playbook/CHECKLIST.md`](./playbook/CHECKLIST.md) |
| **پرامپت بنویسم / مدل و effort را انتخاب کنم** | [`playbook/PROMPTS.md`](./playbook/PROMPTS.md) |
| **خروجی یک نشست را بازبینی کنم / بدانم چه چیزی مرتب اشتباه می‌شود** | [`playbook/PITFALLS.md`](./playbook/PITFALLS.md) |
| **صفحه‌ای با Metronic بسازم** | [`AGENT_TEMPLATE.md`](./AGENT_TEMPLATE.md) (خلاصه) · [`TEMPLATE.md`](./TEMPLATE.md) (کامل) |
| **قابلیتی هنوز پیاده نشده را با روکش «به‌زودی» نشان بدهم** | [`COMING_SOON.md`](./COMING_SOON.md) |
| **با Prisma migration کار کنم** | [`DATABASE_MIGRATIONS.md`](./DATABASE_MIGRATIONS.md) |
| **توکن کمتری بسوزانم** | [`ERROR_PAGES.md`](./ERROR_PAGES.md) | صفحات خطای مشترک (`ErrorState` + `not-found`/`error`/`forbidden`) — و چرا `forbidden()` به‌جای شرط روی پیام خطا |
| [`AGENT_EFFICIENCY.md`](./AGENT_EFFICIENCY.md) |
| **وضعیت کارهای مشترک و کار بعدی را بدانم** | [`ROADMAP.md`](./ROADMAP.md) |
| **مشکل build داکر را حل کنم** | [`docker/`](./docker/) |
| **zombie process / load بالای سرور را بفهمم** | [`docker/PID1_ZOMBIE_REAPING.md`](./docker/PID1_ZOMBIE_REAPING.md) |
| **به سرور on-premise دسترسی بگیرم یا دیپلوی کنم** | [`ops/ETEBAR_ONPREM.md`](./ops/ETEBAR_ONPREM.md) · [`ops/ONPREM_REMOTE_BUILD.md`](./ops/ONPREM_REMOTE_BUILD.md) |
| **Gitea/CI را وصل کنم** | [`ops/GITEA_SETUP.md`](./ops/GITEA_SETUP.md) |
| **SMS بفرستم** | [`integrations/`](./integrations/) |

## 📁 ساختار

| مسیر | توضیح |
|---|---|
| [`playbook/`](./playbook/) | **قالب ساخت اپ جدید** — فرایند، چک‌لیست، پرامپت و انتخاب مدل، تله‌های فرایندی، مهاجرت پروژهٔ موجود |
| [`ROADMAP.md`](./ROADMAP.md) | وضعیت ابتکارات مشترک (core): چه تکمیل شده، چه بعدی است |
| [`AGENT_TEMPLATE.md`](./AGENT_TEMPLATE.md) | خلاصهٔ قوانین سریع Metronic برای agent |
| [`TEMPLATE.md`](./TEMPLATE.md) | راهنمای کامل پیاده‌سازی قالب Metronic |
| [`COMING_SOON.md`](./COMING_SOON.md) | سیستم یکدست «به‌زودی» (`ComingSoon`/`ComingSoonBadge`/`comingSoonToast`/`SampleDataNotice`) — همه‌ی اپ‌ها از همین استفاده کنند |
| [`AGENT_EFFICIENCY.md`](./AGENT_EFFICIENCY.md) | بهینه‌سازی توکن/کیفیت برای agent |
| [`DATABASE_MIGRATIONS.md`](./DATABASE_MIGRATIONS.md) | راهنمای مشترک Prisma migrations برای همهٔ اپ‌ها |
| [`docker/`](./docker/) | مشکلات و راه‌حل‌های build داکر (checklist، root isolation، PID 1 zombie reaping، …) |
| [`ops/`](./ops/) | مستندات عملیاتی جاری (on-prem، Gitea/CI، شبکهٔ فروشگاه) |
| [`integrations/`](./integrations/) | یکپارچه‌سازی‌های مشترک (SMS.ir، ملی‌پیامک، …) |
| [`history/`](./history/) | 📚 **فقط مرجع تاریخی** — migration اولیه به معماری multi-app، پایپ‌لاین Turborepo، یادداشت‌های رفع اشکال قالب |

## 🗂️ اپ‌ها

هر اپ فهرست مستندات خودش را دارد: [`bazaar`](../bazaar/INDEX.md) ·
[`etebar`](../etebar/INDEX.md) · [`kalapix`](../kalapix/INDEX.md) ·
[`aatilis-panel`](../aatilis-panel/INDEX.md) · [`vakil-yar`](../vakil-yar/INDEX.md) ·
[`onboarding-uzify`](../onboarding-uzify/INDEX.md) · [`mizban`](../mizban/) ·
[`payroll`](../payroll/) · [`ai-print-platform`](../ai-print-platform/)

> **کامل‌ترین نمونهٔ زندهٔ فرایند** `docs/bazaar/` است — ۱۶ فاز از اسکلت تا استقرار
> on-premise، با تله‌های عملیاتی و تصمیم‌های باز ثبت‌شده.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۱۲
