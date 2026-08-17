# Core — فهرست مستندات

مستندات مشترک بین همه‌ی اپ‌های Atlas Platform. هر چیزی که به بیش از یک اپ مربوط باشد باید اینجا باشد، نه تکراری در `docs/<app>/`.

## 📖 Quick Navigation

- **قوانین کار با Metronic/UI؟** → [`AGENT_TEMPLATE.md`](./AGENT_TEMPLATE.md) (خلاصه) / [`TEMPLATE.md`](./TEMPLATE.md) (کامل)
- **کار با Prisma migrations؟** → [`DATABASE_MIGRATIONS.md`](./DATABASE_MIGRATIONS.md)
- **حذف تکرار کامپوننت‌های UI بین اپ‌ها؟** → [`migration/UI_CONSOLIDATION_PLAN.md`](./migration/UI_CONSOLIDATION_PLAN.md) (✅ تکمیل‌شده، مرجع تاریخی)
- **آخرین وضعیت کارهای مشترک (core) و کار بعدی؟** → [`ROADMAP.md`](./ROADMAP.md)
- **ارتقای TypeScript 7؟** → [`migration/TYPESCRIPT_7_UPGRADE.md`](./migration/TYPESCRIPT_7_UPGRADE.md) (🔲 متوقف، منتظر اکوسیستم)
- **مشکل Docker build؟** → [`docker/`](./docker/)
- **Zombie process / load سرور بالا بدون علت مشخص؟** → [`docker/PID1_ZOMBIE_REAPING.md`](./docker/PID1_ZOMBIE_REAPING.md)
- **اتصال Gitea/CI؟** → [`ops/GITEA_SETUP.md`](./ops/GITEA_SETUP.md)
- **دسترسی/مدیریت سرور on-premise Etebar؟** → [`ops/ETEBAR_ONPREM.md`](./ops/ETEBAR_ONPREM.md)

## 📁 ساختار

| مسیر | توضیح |
|------|-------|
| [`ROADMAP.md`](./ROADMAP.md) | وضعیت کارهای مشترک (core): چه چیزی تکمیل شده، چه چیزی بعدی است |
| [`AGENT_TEMPLATE.md`](./AGENT_TEMPLATE.md) | خلاصه‌ی قوانین سریع Metronic برای agent |
| [`TEMPLATE.md`](./TEMPLATE.md) | راهنمای کامل پیاده‌سازی قالب Metronic |
| [`AGENT_EFFICIENCY.md`](./AGENT_EFFICIENCY.md) | بهینه‌سازی توکن/کیفیت برای agent |
| [`DATABASE_MIGRATIONS.md`](./DATABASE_MIGRATIONS.md) | راهنمای مشترک Prisma migrations برای همه‌ی اپ‌ها |
| [`docker/`](./docker/) | مشکلات و راه‌حل‌های build داکر (checklist، root isolation، PID 1 zombie reaping، ...) |
| [`turborepo/`](./turborepo/) | تاریخچه و وضعیت پایپ‌لاین Turborepo (`TURBOREPO_SUMMARY.md` جدیدترین است) |
| [`ops/`](./ops/) | مستندات عملیاتی جاری (Gitea/CI) |
| [`migration/`](./migration/) | تاریخچه‌ی migration اولیه‌ی پروژه به معماری multi-app monorepo — فقط مرجع تاریخی |
| [`integrations/`](./integrations/) | یکپارچه‌سازی‌های مشترک (SMS.ir، ...) |
| [`template/`](./template/) | یادداشت‌های رفع اشکال قالب Metronic |

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۴/۱۸
