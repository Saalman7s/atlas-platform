# Onboarding Uzify

اپ ورودی/آنبوردینگ محصول Uzify (برند بازار aatilis-panel) — معرفی محصول، ثبت‌نام، انتخاب نوع سایت، و گرفتن اطلاعات اولیه، قبل از تحویل کاربر به `aatilis-panel` برای مدیریت مستمر.

> این اپ هنوز ساخته نشده — این پوشه، مسیر پیاده‌سازی و تصمیمات معماری را *قبل از* شروع کد مستند می‌کند تا در چند session پیش برویم بدون از دست دادن context.

## چرا این اپ جداست

- **چرخه‌ی build/release متفاوت از پنل** — تغییر متن مارکتینگ نباید نیاز به rebuild کل aatilis-panel داشته باشد.
- **نیاز رندرینگ متفاوت** — static/ISR و سئو-محور، در برابر aatilis-panel که کاملاً client-heavy و پشت auth است.
- **الگوی قبلی همین مونوریپو** — هر app یک surface کاری مستقل دارد (`etebar`, `payroll`, `ai-print`, `mizban`, `aatilis-panel`)، و حتی خود آتیلیس هم سایت مارکتینگش (وردپرس) از پنل جداست.

پیشوند `onboarding-` برای همه‌ی این نوع appها استفاده می‌شود (نه `landing-`، چون فقط صفحه‌ی ثابت نیست — کل قیف ثبت‌نام تا تحویل به پنل را هم شامل می‌شود)، تا در آینده وکیل‌یار (`onboarding-vakilyar`) و مشابه همین الگو را دنبال کنند.

## اجزا (برنامه‌ریزی‌شده)

| بخش | مسیر | تکنولوژی | Port | وضعیت |
|-----|------|----------|------|-------|
| اپلیکیشن | `apps/onboarding-uzify` | Next.js (سبک، بدون auth/DB خودش) | TBD | ساخته نشده |
| Backend واقعی | همان API های `aatilis-panel` (instance روی `panel.uzify.ir`) | — | — | موجود |

**هیچ دیتابیس/Prisma schema اختصاصی ندارد.** این اپ فقط رابط کاربری جلوی API های موجود `aatilis-panel` است (signup، ساخت سایت، پلن‌ها). داده‌ای تکراری ذخیره نمی‌شود.

## نقشه‌ی دامنه

| دامنه | نقش | وضعیت |
|-------|-----|-------|
| `uzify.ir` | این اپ (مارکتینگ + ثبت‌نام + wizard اولیه) | DNS/SSL واقعی آماده (UZ-01)؛ فعلاً موقتاً به همون `aatilis-panel` proxy می‌شه تا UZ-02/UZ-04 |
| `panel.uzify.ir` | نمونه‌ی `aatilis-panel` برای مدیریت مستمر (جایگزین `panel.aatilis.ir` که حذف شده) | **راه‌اندازی شد** (UZ-01) — site واقعی در aaPanel، SSL واقعی، proxy به پورت 3016 |
| `aatilis.ir` | آژانس/بلاگ قدیمی — کاملاً جدا، دست‌نخورده | فعال |

## مستندات

| فایل | محتوا |
|------|-------|
| [`ROADMAP.md`](./ROADMAP.md) | وضعیت فعلی و ترتیب کار |
| [`architecture/OVERVIEW.md`](./architecture/OVERVIEW.md) | معماری cross-app: CORS، session handoff، تصمیم‌های فنی |
| [`tasks/TASKS.md`](./tasks/TASKS.md) | چک‌لیست دقیق برای session‌های بعدی |
| [`deployment/CHECKLIST.md`](./deployment/CHECKLIST.md) | دامنه/SSL/env/docker |
