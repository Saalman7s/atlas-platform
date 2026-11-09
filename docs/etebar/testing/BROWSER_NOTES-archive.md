
## تله‌ها — قدیمی (آرشیو از BROWSER_NOTES.md، ۱۴۰۵/۰۸/۲۰)

- ۱۴۰۵/۰۸/۱۷: جلالی‌ تاریخ‌تولد در `/register/personnel/step-1` — کلیک ماهانه کند است؛ کلیک روی برچسب ماه/سال (مثل «مهر،۱۴۰۵») گرید سال باز می‌کند، هر کلیک روی فلش قبلی/بعدی در آن گرید ۱۲ سال می‌پرد (نه یک ماه).
- ۱۴۰۵/۰۸/۱۷: `/register/personnel/step-1` بدون `?mobile=09xxxxxxxxx` در URL فوراً به `/login` ریدایرکت می‌کند (چک `MOBILE_REGEX` در `useEffect`).
- ۱۴۰۵/۰۸/۱۶: ثبت‌نام پرسنل (`/register/personnel/step-1`) خودش KYC mock را صدا می‌زند و `identityVerifiedAt`/`mobileVerifiedAt` را همان لحظه پر می‌کند — یعنی هر حساب تازه‌ثبت‌نام‌شده از نظر احراز هویت already-verified است؛ برای تست «پرسنل بی‌احراز» باید دنبال مسیر دیگری (import roster + ورود بدون ثبت‌نام کامل) بود، نه ثبت‌نام معمولی.
- ۱۴۰۵/۰۸/۱۶: `flow-check.mjs --gate-only` روی etebar (docker-compose، پورت ۳۰۰۲ با NAT از docker-proxy) با «could not parse pid from ss output» شکست می‌خورد — ss روی هاست pid سوکت docker-proxy (مالک root) را نمی‌دهد، و حتی با pid هم چون LISTEN واقعی داخل netns کانتینر است نه روی هاست. این محدودیت ابزار برای هر اپ docker-compose-ای با پورت NAT شده صادق است، نه فقط etebar. تأیید دستی: `git -C <repo> merge-base --is-ancestor <sha> HEAD` روی checkout مشترک (همانی که کانتینر mount می‌کند) هر شش sha را ancestor نشان داد.

## هشدار نادرست (آرشیو از BROWSER_NOTES.md، ۱۴۰۵/۰۸/۱۹)

- ۱۴۰۵/۰۸/۱۶: گیت exit 3 ابزار flow-check بابت sha نبود، فقط محدودیت docker-proxy — تأیید دستی git کافی بود، مدیر پذیرفت.
