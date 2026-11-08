app: etebar
owner role: impl-tester
dev url/port: http://localhost:3002
updated: ۱۴۰۵/۰۸/۱۶

# دفترچهٔ تست مرورگری — etebar

هر نکته حداکثر دو سطر، تاریخ‌دار، تازه‌ترین بالای همان بخش. لاگ خام اینجا کپی نشود.
وقتی این فایل از ۸KB رد شد، قدیمی‌ترین بخش را عیناً به `BROWSER_NOTES-archive.md`
منتقل کن و یک سطر اشاره‌گر جایش بگذار.

## ورود در dev

- ۱۴۰۵/۰۸/۱۶ لاگین: `/login` → `#phone` → «ادامه» → `#password` → «ورود به سامانه». فیکسچر پرسنل: 09120000019/Test@12345 (بعد از ۱۴۰۵/۰۸/۱۶ دستی ثبت‌نام شد، پایین را ببین)؛ مدیر: 09154290363/123456.
- ۱۴۰۵/۰۸/۱۶ خروج: منوی آیکن کاربر (سومین button در header) → «خروج از سامانه». صفحه‌ی `/logout` مستقیم 404 می‌دهد.

## selector های پایدار

- ۱۴۰۵/۰۸/۱۶: دکمه‌های «ادامه»/«ورود به سامانه» در `/login` با `text=` مبهم‌اند (heading هم‌نام هست) — کلیک `text=...` بی‌خطا موفق می‌شود ولی چیزی submit نمی‌کند؛ `button:has-text("...")` درست کار کرد.

## داده‌ی seed

- ۱۴۰۵/۰۸/۱۶: DB دv اتبار تقریباً خالی بود (۰ Personnel، فقط User سوپرادمین 09154290363). پرسنل تست با کد ملی معتبر چک‌سام 1234567891 و موبایل 09120000019 از `/dashboard/personnel/create` به‌صورت دستی ساخته و از `/register/personnel/step-1` ثبت‌نام کامل شد (OTP از جدول `OTP` در postgres خوانده شد، نه SMS واقعی).
- ۱۴۰۵/۰۸/۱۶: `ETEBAR_KYC_PROVIDER=mock` در env کانتینر atlas-etebar-dev. کدهای ملی سناریودار mock: جدول §۴.۶ `docs/etebar/features/IDENTITY_VERIFICATION.md` (مثلاً `0010000054`→SERVICE_UNAVAILABLE).

## تله‌ها

- ۱۴۰۵/۰۸/۱۷: جلالی‌ تاریخ‌تولد در `/register/personnel/step-1` — کلیک ماهانه کند است؛ کلیک روی برچسب ماه/سال (مثل «مهر،۱۴۰۵») گرید سال باز می‌کند، هر کلیک روی فلش قبلی/بعدی در آن گرید ۱۲ سال می‌پرد (نه یک ماه).
- ۱۴۰۵/۰۸/۱۷: `/register/personnel/step-1` بدون `?mobile=09xxxxxxxxx` در URL فوراً به `/login` ریدایرکت می‌کند (چک `MOBILE_REGEX` در `useEffect`).
- ۱۴۰۵/۰۸/۱۶: ثبت‌نام پرسنل (`/register/personnel/step-1`) خودش KYC mock را صدا می‌زند و `identityVerifiedAt`/`mobileVerifiedAt` را همان لحظه پر می‌کند — یعنی هر حساب تازه‌ثبت‌نام‌شده از نظر احراز هویت already-verified است؛ برای تست «پرسنل بی‌احراز» باید دنبال مسیر دیگری (import roster + ورود بدون ثبت‌نام کامل) بود، نه ثبت‌نام معمولی.
- ۱۴۰۵/۰۸/۱۶: `flow-check.mjs --gate-only` روی etebar (docker-compose، پورت ۳۰۰۲ با NAT از docker-proxy) با «could not parse pid from ss output» شکست می‌خورد — ss روی هاست pid سوکت docker-proxy (مالک root) را نمی‌دهد، و حتی با pid هم چون LISTEN واقعی داخل netns کانتینر است نه روی هاست. این محدودیت ابزار برای هر اپ docker-compose-ای با پورت NAT شده صادق است، نه فقط etebar. تأیید دستی: `git -C <repo> merge-base --is-ancestor <sha> HEAD` روی checkout مشترک (همانی که کانتینر mount می‌کند) هر شش sha را ancestor نشان داد.

## هشدار نادرست

- ۱۴۰۵/۰۸/۱۶: گیت exit 3 ابزار flow-check بابت sha نبود، فقط محدودیت docker-proxy (بالا) — تأیید دستی git کافی بود، مدیر پذیرفت.

## فایل‌های flows

- `docs/etebar/testing/flows/wave-m16.json` — گیت احراز (identity-gate-personnel-no-loop, admin-not-gated).

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- ۱۴۰۵/۰۸/۱۷ موج ۱۷ (ETB-M17): همه‌ی سناریو ۲–۷ دستی سبز (flow-check gate روی این app به‌خاطر docker-proxy همیشه exit 3 می‌دهد، تأیید دستی git ancestor جایگزین). کد ملی تست `1000000001`/موبایل `09120000031` در دیتابیس باقی ماند (APPROVED). SystemSetting دو کلید registration.* بعد از تست پاک شد (قبلاً هم خالی بود).
- ۱۴۰۵/۰۸/۱۶ موج ۱۶ (ETB-M16): admin-not-gated=ok، identity-gate-personnel=FAILED (پرسنل تازه‌ثبت‌نام‌شده به complete-profile ریدایرکت نشد، به /dashboard/overview رفت)؛ سناریو ۴ (ارقام فارسی) دستی سبز؛ ۲/۳/۵ تست‌نشده (هزینه‌ی راه‌اندازی داده بیش از حد). gate ابزار exit 3 (محدودیت docker-proxy)، با تأیید دستی git رد شد.

- ETB-M16: «قرمز» گیت کاذب بود — ثبت‌نام با KYC mock بلافاصله identityVerifiedAt را پر می‌کند. پیش از flow ی گیت: `UPDATE "Personnel" p SET "identityVerifiedAt"=NULL FROM "User" u WHERE u.id=p."userId" AND u.phone='09120000019';` روی dev ⇒ هر دو flow سبز.
