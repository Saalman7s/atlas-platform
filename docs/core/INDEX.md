# Core — فهرست مستندات

مستندات مشترک بین همهٔ اپ‌های Atlas Platform. هر چیزی که به بیش از یک اپ مربوط باشد
باید این‌جا باشد، نه تکراری در `docs/<app>/`.

## 📖 من می‌خواهم…

| … | → |
|---|---|
| **یک اپ جدید بسازم** | [`playbook/NEW_APP.md`](./playbook/NEW_APP.md) — و اول [`playbook/NEW_APP_BRIEF.md`](./playbook/NEW_APP_BRIEF.md) را پر کنید |
| **پروژهٔ موجودی را به پلتفرم بیاورم** | [`playbook/MIGRATE_EXISTING.md`](./playbook/MIGRATE_EXISTING.md) |
| **بدانم چه فایل‌هایی برای اپ جدید باید لمس شوند** | [`playbook/CHECKLIST.md`](./playbook/CHECKLIST.md) |
| **پرامپت بنویسم / مدل و effort را انتخاب کنم** | [`playbook/PROMPTS.md`](./playbook/PROMPTS.md) |
| **خروجی یک نشست را بازبینی کنم / بدانم چه چیزی مرتب اشتباه می‌شود** | [`playbook/PITFALLS.md`](./playbook/PITFALLS.md) |
| **بدانم یک سند به کدام زبان نوشته شود** | [`playbook/LANGUAGE.md`](./playbook/LANGUAGE.md) |
| **صفحه‌ای با Metronic بسازم** | [`AGENT_TEMPLATE.md`](./AGENT_TEMPLATE.md) (خلاصه) · [`TEMPLATE.md`](./TEMPLATE.md) (کامل) |
| **قابلیتی هنوز پیاده نشده را با روکش «به‌زودی» نشان بدهم** | [`COMING_SOON.md`](./COMING_SOON.md) |
| **صفحهٔ عمومی کش‌پذیر با چند جایگاه پویا برای کاربر واردشده (دکمه‌های هدر/هیرو)** | [`auth/SESSION_AREA.md`](./auth/SESSION_AREA.md) |
| **با Prisma migration کار کنم** | [`DATABASE_MIGRATIONS.md`](./DATABASE_MIGRATIONS.md) |
| **توکن کمتری بسوزانم** | [`ops/TOKEN_ECONOMY.md`](./ops/TOKEN_ECONOMY.md) (اعداد واقعی و قواعد) · [`AGENT_EFFICIENCY.md`](./AGENT_EFFICIENCY.md) (سطح دستور) |
| **کل schema را برای یک تغییر معماری بخوانم** | [`ops/TOKEN_ECONOMY.md`](./ops/TOKEN_ECONOMY.md) §۶ |
| **یک فاز را با نشست مدیر و agent های زیردست پیاده کنم** | [`ops/IMPLEMENTATION_MANAGEMENT.md`](./ops/IMPLEMENTATION_MANAGEMENT.md) |
| **در مرورگر تست کنم بدون اینکه بودجهٔ کارت را بسوزانم** | [`ops/BROWSER_TESTING.md`](./ops/BROWSER_TESTING.md) — نردبان اثبات، بودجهٔ عددی، چک‌لیست کارت‌نویس |
| **ببینم کارشناس فنی در نشست‌هایش چه می‌کند** | [`ops/SESSION_OVERSIGHT.md`](./ops/SESSION_OVERSIGHT.md) |
| **اپراتوری بگذارم که دستیارها را براند ولی به کد دست نزند** | [`ops/AGENT_FARM.md`](./ops/AGENT_FARM.md) |
| **گزارش ساعتی یا آخر روز از کار همه بگیرم** | [`ops/AGENT_FARM.md`](./ops/AGENT_FARM.md) §۵ · `scripts/ops/standup.sh` |
| **درس‌های یک فاز را وارد مستندات کنم (بهبود خودکار)** | [`ops/IMPLEMENTATION_MANAGEMENT.md`](./ops/IMPLEMENTATION_MANAGEMENT.md) §۶.۵ · `scripts/ops/retro.sh` + `/impl-retro` |
| **بدانم کدام اپ یک ماژول را بهتر دارد (مرجع کپی) یا چه چیزی آمادهٔ هسته است** | [`ops/MATURITY_LEDGER.md`](./ops/MATURITY_LEDGER.md) |
| **صفحهٔ خطای مشترک بسازم** | [`ERROR_PAGES.md`](./ERROR_PAGES.md) — و چرا `forbidden()` به‌جای شرط روی پیام خطا |
| **وضعیت کارهای مشترک و کار بعدی را بدانم** | [`ROADMAP.md`](./ROADMAP.md) |
| **مشکل build داکر را حل کنم** | [`docker/`](./docker/) |
| **zombie process / load بالای سرور را بفهمم** | [`docker/PID1_ZOMBIE_REAPING.md`](./docker/PID1_ZOMBIE_REAPING.md) |
| **به سرور on-premise دسترسی بگیرم یا دیپلوی کنم** | [`ops/ETEBAR_ONPREM.md`](./ops/ETEBAR_ONPREM.md) · [`ops/ONPREM_REMOTE_BUILD.md`](./ops/ONPREM_REMOTE_BUILD.md) |
| **Gitea/CI را وصل کنم** | [`ops/GITEA_SETUP.md`](./ops/GITEA_SETUP.md) |
| **SMS بفرستم** | [`integrations/`](./integrations/) |

## 📁 ساختار

| مسیر | توضیح |
|---|---|
| [`playbook/`](./playbook/) | **قالب ساخت اپ جدید** — بریف معمار، فرایند، چک‌لیست، پرامپت و انتخاب مدل، تله‌های فرایندی، مهاجرت پروژهٔ موجود |
| [`playbook/NEW_APP_BRIEF.md`](./playbook/NEW_APP_BRIEF.md) | ده بندی که **شما** باید به نشست معمار بدهید — چیزی که از مخزن کشف نمی‌شود |
| [`ROADMAP.md`](./ROADMAP.md) | وضعیت ابتکارات مشترک (core): چه تکمیل شده، چه بعدی است |
| [`AGENT_TEMPLATE.md`](./AGENT_TEMPLATE.md) | خلاصهٔ قوانین سریع Metronic برای agent |
| [`TEMPLATE.md`](./TEMPLATE.md) | راهنمای کامل پیاده‌سازی قالب Metronic |
| [`COMING_SOON.md`](./COMING_SOON.md) | سیستم یکدست «به‌زودی» (`ComingSoon`/`ComingSoonBadge`/`comingSoonToast`/`SampleDataNotice`) — همه‌ی اپ‌ها از همین استفاده کنند |
| [`auth/SESSION_AREA.md`](./auth/SESSION_AREA.md) | `@atlas/auth/session` — جایگاه پویای نشست روی صفحهٔ ISR (کوکی نشانگر + اسکریپت بوت + `SessionArea`) |
| [`AGENT_EFFICIENCY.md`](./AGENT_EFFICIENCY.md) | بهینه‌سازی توکن/کیفیت در سطح دستور — با [`ops/TOKEN_ECONOMY.md`](./ops/TOKEN_ECONOMY.md) بخوانید |
| [`DATABASE_MIGRATIONS.md`](./DATABASE_MIGRATIONS.md) | راهنمای مشترک Prisma migrations برای همهٔ اپ‌ها |
| [`docker/`](./docker/) | مشکلات و راه‌حل‌های build داکر (checklist، root isolation، PID 1 zombie reaping، …) |
| [`ops/`](./ops/) | مستندات عملیاتی جاری (on-prem، Gitea/CI، شبکهٔ فروشگاه، مدیریت پیاده‌سازی با agent) |
| [`ops/IMPLEMENTATION_MANAGEMENT.md`](./ops/IMPLEMENTATION_MANAGEMENT.md) | پروتکل مدیر/کارگر: task pack، انتخاب agent، بودجهٔ context و تحویل در ۵۰٪. agent ها در [`.claude/agents/`](../../.claude/agents/) |
| [`ops/SESSION_OVERSIGHT.md`](./ops/SESSION_OVERSIGHT.md) | نظارت بر نشست‌ها — سه حالت حساب/ماشین و اینکه هر کدام چه دیدی می‌دهد |
| [`ops/AGENT_FARM.md`](./ops/AGENT_FARM.md) | لایهٔ انسانی: اپراتور با Remote Control نشست مدیر را می‌راند، کد روی لپ‌تاپ می‌ماند. تخصیص حساب، چرخهٔ روزانه، و مرزهایی که این معماری نمی‌دهد |
| [`ops/MATURITY_LEDGER.md`](./ops/MATURITY_LEDGER.md) | دفتر پختگی: لایهٔ L0–L5 به ازای (اپ، ماژول) و مسیر رفتن ماژول به هسته. دفتر در [`ops/ledger/`](./ops/ledger/)، ابزارش `scripts/ops/ledger.sh` — `best <module>` جواب «از کدام اپ کپی کنم» را می‌دهد |
| [`ops/TOKEN_ECONOMY.md`](./ops/TOKEN_ECONOMY.md) | اقتصاد توکن اندازه‌گیری‌شده روی ۱۵۴ نشست این مخزن: توکن حمل‌شده، هزینهٔ هر ابزار، قواعد، و دو hook اجباری |
| [`integrations/`](./integrations/) | یکپارچه‌سازی‌های مشترک (SMS.ir، ملی‌پیامک، …) |
| [`research/accounting/`](./research/accounting/INDEX.md) | 🔍 **دانشنامهٔ نرم‌افزارهای حسابداری** — بررسی میدانی رقبای ایرانی (شایگان، با ۳۰ عکس محیط)، الگوهای تقطیرشده، و پنج مخزن open-source موجود در `docs/bazaar/templates/` با وضعیت مجوزشان. مصرف‌کننده: فاز ۲۴ و ۲۵ بازار |
| [`history/`](./history/) | 📚 **فقط مرجع تاریخی** — migration اولیه به معماری multi-app، پایپ‌لاین Turborepo، یادداشت‌های رفع اشکال قالب |

## 🗂️ اپ‌ها

> [`smart-org`](../smart-org/INDEX.md) — **فاز ۰ شروع نشده.** محصولی که همین مدل کاری
> به آن تبدیل می‌شود؛ بریفش آماده است: [`smart-org/BRIEF.md`](../smart-org/BRIEF.md).

هر اپ فهرست مستندات خودش را دارد: [`bazaar`](../bazaar/INDEX.md) ·
[`etebar`](../etebar/INDEX.md) · [`kalapix`](../kalapix/INDEX.md) ·
[`aatilis-panel`](../aatilis-panel/INDEX.md) · [`vakil-yar`](../vakil-yar/INDEX.md) ·
[`onboarding-uzify`](../onboarding-uzify/INDEX.md) · [`mizban`](../mizban/) ·
[`payroll`](../payroll/) · [`ai-print-platform`](../ai-print-platform/)

> **کامل‌ترین نمونهٔ زندهٔ فرایند** `docs/bazaar/` است — ۱۶ فاز از اسکلت تا استقرار
> on-premise، با تله‌های عملیاتی و تصمیم‌های باز ثبت‌شده.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۱۲
