app: bazaar
owner role: impl-tester
dev url/port: http://localhost:3007 (prod: https://ayeh.aaween.ir)
updated: ۱۴۰۵/۰۹/۰۳

# دفترچهٔ تست مرورگری — bazaar

هر نکته حداکثر دو سطر، تاریخ‌دار، تازه‌ترین بالای همان بخش. لاگ خام اینجا کپی نشود.
وقتی این فایل از ۸KB رد شد، قدیمی‌ترین بخش را عیناً به `BROWSER_NOTES-archive.md`
منتقل کن و یک سطر اشاره‌گر جایش بگذار.

## ورود در dev

- ۱۴۰۵/۰۹/۰۳: در production (`ayeh.aaween.ir`) سلکتور فرم `#email`/`#password` است (نه `input[name=identifier]`)؛ کوکی `__Secure-next-auth.session-token` (prefix `__Secure-` چون https).
- صفحهٔ `/login` SSR است (متن واقعی در HTML اولیه)؛ صفحات بعد از ورود (`/pos`, `/products`, `/invoices`) کاملاً CSR‌اند — HTML اولیه فقط اسپینر دارد، باید با `waitForText` (مثلاً روی «تومان») صبر کرد.

## selector های پایدار

- ۱۴۰۵/۰۹/۰۳: `button[type="submit"]` برای ورود؛ ناوبری با متن فارسی (`محصولات`، `فاکتورها`) در هدر بالا.

## داده‌ی seed

- ۱۴۰۵/۰۹/۰۳ (production `ayeh_db`): آوین = ۶۲ محصول، ۸ فاکتور، ۲ کاربر (تأیید کارت deploy-ayeh/02).

## تله‌ها

- ۱۴۰۵/۰۹/۰۳: بعد از `signout` موفق (کوکی پاک، `/api/auth/session` خالی)، رفتن به `/pos` در مرورگر **ریدایرکت به `/login` نمی‌کند** — روی اسپینر «در حال بارگذاری...» می‌ماند (دیده‌شده ۲۰ثانیه). گارد احراز سمت کلاینت است، نه middleware — این یک یافته‌است نه فرضیه، به کارت بسپار.
- کلیک روی منوی کاربر/متن «خروج» در UI پیدا نشد (نه `button:has-text`، نه `text=`)؛ برای تست خروج به‌جای آن مسیر رسمی NextAuth (`/api/auth/signout` + `#submitButton`) استفاده شد.

## هشدار نادرست

- ۱۴۰۵/۰۹/۰۳: `favicon.ico`/`manifest.json`/`apple-touch-icon.png` همه ۴۰۴ در production — بی‌ربط، `console.error` کاذب تولید می‌کنند؛ `expectNoConsoleErrors` را بعد از اولین goto دیگر استفاده نکن (cumulative است).

## فایل‌های flows

- `docs/bazaar/testing/flows/bzr-m33-prod.json` — BZR-M33: ورود، `/pos`، `/products`، `/invoices` روی production.
- `docs/bazaar/testing/flows/bzr-m33-logout-check.json` — تشخیص رفتار بعد از signout.

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- ۱۴۰۵/۰۹/۰۳، BZR-M33 (production `ayeh.aaween.ir` پس از سوییچ DNS)، login/pos/products/invoices: PASS؛ logout: یافته (ریدایرکت کلاینتی کار نمی‌کند).
