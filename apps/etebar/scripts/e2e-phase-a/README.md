# E2E فاز A — ثبت‌نام تا خرید سهام (ETB-M4)

فقط dev. داده‌ی ساختگی (کد ملی `99000000x`، موبایل `0999000000x`؛ `0010000011` = سناریوی «شاهکار ناموفق» ی mock).
گزارش و نتیجه: `docs/etebar/E2E_1405-07.md`.

پیش‌نیاز: دیتابیس dev تازه (`migrate deploy` + `db:seed`)، `pnpm turbo run build --filter='@atlas/etebar^...'`،
سرور روی `BASE` (پیش‌فرض `http://localhost:4100`)، کانتینر `atlas-postgres-dev` (OTP از جدول `OTP` خوانده می‌شود و چاپ نمی‌شود).
**registration-v2:** ورود با **رمز عبور** (نه OTP). کلیدهای تنظیمات تازه: `registration.allowOffRoster` (پیش‌فرض `false`) و `registration.offRosterApproval` (پیش‌فرض `ADMIN`).

| ترتیب | فایل | کار |
|---|---|---|
| ۱ | `setup.mjs` | تنظیم `identity_mode_share_purchase=enforce` + کلیدهای `registration.*`، ۵ پرسنل، ورود سهام با دو برابرسازی |
| ۲ | `run14.mjs` | سناریو ۱–۴ تا لینک درگاه + سناریوهای OR-1–OR-3 (خارج از فهرست + تأیید مدیر) (`SKIP_REG=1` برای تکرار بی ثبت‌نام) |
| ۳ | `pay.mjs <trackId> success\|fail` | sandbox زیبال از راه HTTP (مرورگر Playwright ی ماشین مشترک است) |
| ۴ | `retryB.mjs` ← `pay.mjs` | خرید دوباره پس از ناموفق |
| ۵ | `approve.mjs` | تأیید مدیر، موجودی نهایی، گزارش شمارش |
| — | `authz.mjs` | دسترسی نقش PERSONNEL به `/api/personnel` (کارت `docs/etebar/tasks/todo/API_AUTHZ_PERSONNEL.md`) |

با کلید زحل واقعی: فقط **یک** persona با داده‌ی واقعی (سقف ۵ استعلام) — persona را از `test-data.md` بساز، در گیت ننویس.
