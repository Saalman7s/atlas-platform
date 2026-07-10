# میزبان — نقشه‌راه (Roadmap)

> منبع اصلی وضعیت: [`tasks/TASKS.md`](./tasks/TASKS.md). این اپ برای **MVP کاملاً feature-complete** است (فازهای ۰، ۱، ۲، ۴، ۵) — فقط فاز ۳ (خیریه) عمداً به تعویق افتاده.

## ✅ تکمیل‌شده

| فاز | جزئیات |
|---|---|
| فاز ۰ — Scaffold | ساختار اپ، Prisma schema، NextAuth (JWT)، Multi-Tenant با `tenantId`، پایه‌ی UI از Metronic/RTL، Docker Compose + بک‌آپ خودکار (commit `2ab5eda`→`048cc58`) |
| فاز ۱ — پذیرش + گیت | مدیریت رویداد (CRUD، قاعده‌ی تک-ACTIVE)، ثبت سرپرست/عضو با اعتبارسنجی checksum، تخصیص کارت (کمترین شماره‌ی آزاد)، لاگ ورود (ورود مجدد با همون کارت مجازه، بدون خطا)، KPI dashboard، اسکن بارکد اختیاری با دوربین موبایل |
| فاز ۲ — امانات | ثبت رسید امانت شماره‌دار، برگشت فقط کامل (بدون partial)، لیست امانات با فیلتر وضعیت |
| فاز ۴ — SuperAdmin | داشبورد مدیریت multi-tenant، CRUD تنانت، لیست کاربران per-tenant، toggle فعال/غیرفعال، bootstrap خودکار SUPERADMIN اولیه با رمز تصادفی امن در لاگ |
| فاز ۵ — خروج موقت + برنامه‌ریزی وعده | بازطراحی کامل ماژول گیت: `scanCard()` بدون state، `registerTemporaryExit()`، `registerFullExitFromGate()` (scope فرد/گروه/اعضای گروه)، زمان‌بندی وعده‌ی غذایی per-event، ردیابی وضعیت حضور (NOT_ENTERED/INSIDE/TEMP_OUT)، dashboard اشغال. تست end-to-end انجام شده (`features/GATE_TEMP_EXIT_AND_MEALS.md`) |
| وضعیت مهمان و پیش‌ثبت‌نام | مدل `PersonStatus`، فرم عمومی `/register/[tenantSlug]` بدون auth، انتقال خودکار به NO_SHOW، فیلتر/اکشن در جدول مهمانان (`features/GUEST_STATUS_REGISTRATION.md`) |
| Deployment | راهنمای کامل on-prem ویندوز، بک‌آپ ۱۴روزه با `pg_dump`، اسکریپت restore، `docker-compose.mizban.yml` مستقل از استک SaaS |

## 🔲 کار بعدی

- **فاز ۳ — خیریه (Charity)** — عمداً **اختیاری/به‌تعویق‌افتاده** علامت‌گذاری شده در `tasks/TASKS.md` (F3-1, F3-2). مدل `CharityAsset`/`CharityLoan` هنوز اضافه نشده.
- **پرداخت‌های جزئی فاز ۴ (F4-3)** — چاپ کارت/گروه (اولویت پایین، فقط اگر مشتری پرینتر داشته باشه)، لاگ فعالیت سبک برای امنیت/ردیابی.
- **ایجاد تنانت اول در production** — bootstrap SuperAdmin کار می‌کنه، ولی ایجاد اولین تنانت/کاربر در Docker هنوز دستی است تا UI کامل بشه (`deployment/CHECKLIST.md` بند ۵).

## ⚠️ سند نیازمند sync

- **`PROJECT_CONTEXT.md` §BR-05** هنوز قاعده‌ی قدیمی («فقط ورود، بدون خطای ورود مجدد، بدون خروج») رو نشون می‌ده، در حالی که این قاعده رسماً با BR-13/BR-14 (انتخاب ورود/خروج بر اساس وضعیت حضور، خروج کامل با ابطال کارت) در `features/GATE_TEMP_EXIT_AND_MEALS.md` جایگزین شده. `PROJECT_CONTEXT.md` هنوز sync نشده.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۴/۱۸
