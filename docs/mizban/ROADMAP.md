# میزبان — نقشه‌راه (Roadmap)

> منبع اصلی وضعیت: [`tasks/TASKS.md`](./tasks/TASKS.md). این اپ برای **MVP کاملاً feature-complete** است (فازهای ۰، ۱، ۲، ۴، ۵، ۶) — فقط فاز ۳ (خیریه) عمداً به تعویق افتاده.

## ✅ تکمیل‌شده

| فاز | جزئیات |
|---|---|
| فاز ۰ — Scaffold | ساختار اپ، Prisma schema، NextAuth (JWT)، Multi-Tenant با `tenantId`، پایه‌ی UI از Metronic/RTL، Docker Compose + بک‌آپ خودکار (commit `2ab5eda`→`048cc58`) |
| فاز ۱ — پذیرش + گیت | مدیریت رویداد (CRUD، قاعده‌ی تک-ACTIVE)، ثبت سرپرست/عضو با اعتبارسنجی checksum، تخصیص کارت (کمترین شماره‌ی آزاد)، لاگ ورود (ورود مجدد با همون کارت مجازه، بدون خطا)، KPI dashboard، اسکن بارکد اختیاری با دوربین موبایل |
| فاز ۲ — امانات | ثبت رسید امانت شماره‌دار، برگشت فقط کامل (بدون partial)، لیست امانات با فیلتر وضعیت |
| فاز ۴ — SuperAdmin | داشبورد مدیریت multi-tenant، CRUD تنانت، لیست کاربران per-tenant، toggle فعال/غیرفعال، bootstrap خودکار SUPERADMIN اولیه با رمز تصادفی امن در لاگ |
| فاز ۵ — خروج موقت + برنامه‌ریزی وعده | بازطراحی کامل ماژول گیت: `scanCard()` بدون state، `registerTemporaryExit()`، `registerFullExitFromGate()` (scope فرد/گروه/اعضای گروه)، زمان‌بندی وعده‌ی غذایی per-event، ردیابی وضعیت حضور (NOT_ENTERED/INSIDE/TEMP_OUT)، dashboard اشغال. تست end-to-end انجام شده (`features/GATE_TEMP_EXIT_AND_MEALS.md`) |
| وضعیت مهمان و پیش‌ثبت‌نام | مدل `PersonStatus`، فرم عمومی `/register/[tenantSlug]` بدون auth، انتقال خودکار به NO_SHOW، فیلتر/اکشن در جدول مهمانان (`features/GUEST_STATUS_REGISTRATION.md`) |
| فاز ۶ — گزارش نهایی + نظرسنجی + پیامک | «اتمام دوره» (`closedAt`) → `/dashboard/reports/[eventId]` با ۱۲ بخش قابل‌انتخاب (بازسازی بازه‌های حضور از `EntryLog`)، قالب مدیریتی (PDF/چاپ + دو اکسل) و اجتماعی (PNG استوری/مربع با `html-to-image`)؛ نظرسنجی درختی per-tenant با seed پیش‌فرض، فرم عمومی `/survey/[tenantSlug]`، پنل نتایج `/dashboard/survey`؛ پیامک SMS.ir per-tenant از DB (نه env) با قالب‌های پویا، کمپین `ShortLink` یکتا per-گیرنده + قیف `LinkEvent` (CLICK/START/COMPLETE/FAIL) از `/l/[code]`؛ کسری‌های دوره (`EventIssue`) از صفحه‌ی گزارش. end-to-end در dev تست شده (`features/EVENT_REPORT_SURVEY_SMS.md`) |
| Deployment | راهنمای کامل on-prem ویندوز، بک‌آپ ۱۴روزه با `pg_dump`، اسکریپت restore، `docker-compose.mizban.yml` مستقل از استک SaaS |

## 🔲 کار بعدی

- **فاز ۳ — خیریه (Charity)** — عمداً **اختیاری/به‌تعویق‌افتاده** علامت‌گذاری شده در `tasks/TASKS.md` (F3-1, F3-2). مدل `CharityAsset`/`CharityLoan` هنوز اضافه نشده.
- **پرداخت‌های جزئی فاز ۴ (F4-3)** — چاپ کارت/گروه (اولویت پایین، فقط اگر مشتری پرینتر داشته باشه)، لاگ فعالیت سبک برای امنیت/ردیابی.
- **ایجاد تنانت اول در production** — bootstrap SuperAdmin کار می‌کنه، ولی ایجاد اولین تنانت/کاربر در Docker هنوز دستی است تا UI کامل بشه (`deployment/CHECKLIST.md` بند ۵).
- **تست زنده «اتمام دوره» روی dev DB مشترک انجام نشد** — چون دوره‌ی ACTIVE موجود (`اربعین`) داده‌ی مشترک بین سشن‌هاست و بستنش می‌تونه تست‌های دیگه رو مختل کنه؛ منطق `closeEvent`/`closedAt` با tsc + مرور کد تأیید شده ولی سناریوی کامل «اتمام دوره → ریدایرکت گزارش» به‌صورت زنده کلیک نشده. ارسال واقعی کمپین پیامک هم تست نشده (کلید SMS.ir واقعی در dev نیست)؛ مسیر lookup/eligibility/duplicate/submit نظرسنجی و `/l/[code]` به‌صورت کامل زنده تست شدند.

## 💡 بهبودهای پیشنهادی آینده

- **ورود OTP پیامکی** — زیرساخت قالب `LOGIN_OTP` و `sendOtp()` در `features/EVENT_REPORT_SURVEY_SMS.md` آماده شده؛ فلوی کامل ورود با کد یکبارمصرف (برای پرسنل پنل یا تایید موبایل فرم‌های عمومی) تسک جدا.
- **صف/retry برای کمپین‌های پیامکی بزرگ** — ارسال فعلی درجا و ترتیبی است؛ اگر تعداد گیرندگان از چند هزار گذشت، صف سبک + ادامه‌ی کمپین ناتمام لازم می‌شود.
- **آرشیو مقایسه‌ای دوره‌ها** — حالا که گزارش per-دوره داریم، صفحه‌ی مقایسه‌ی چند دوره (روند رشد ورودی‌ها/رضایت بین دوره‌ها) قدم طبیعی بعدی است.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۴/۲۶
