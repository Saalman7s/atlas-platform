app: etebar
owner role: impl-tester
dev url/port: http://localhost:3002
updated: ۱۴۰۵/۰۸/۱۶

# دفترچهٔ تست مرورگری — etebar

هر نکته حداکثر دو سطر، تاریخ‌دار، تازه‌ترین بالای همان بخش. لاگ خام اینجا کپی نشود.
وقتی این فایل از ۸KB رد شد، قدیمی‌ترین بخش را عیناً به `BROWSER_NOTES-archive.md`
منتقل کن و یک سطر اشاره‌گر جایش بگذار.

## ورود در dev

- ۱۴۰۵/۰۸/۱۶ لاگین: `/login` → `#phone` → «ادامه» → `#password` → «ورود به سامانه». فیکسچر پرسنل: 09120000019/Test@12345؛ مدیر: 09154290363/123456.

## selector های پایدار

-

## داده‌ی seed

- ۱۴۰۵/۸/۱۶: `ETEBAR_KYC_PROVIDER=mock` در env کانتینر atlas-etebar-dev (شبیه‌ساز احراز dev).

## تله‌ها

- ۱۴۰۵/۰۸/۱۶: `flow-check.mjs --gate-only` روی etebar (docker-compose، پورت ۳۰۰۲ با NAT از docker-proxy) با «could not parse pid from ss output» شکست می‌خورد — ss روی هاست pid سوکت docker-proxy (مالک root) را نمی‌دهد، و حتی با pid هم چون LISTEN واقعی داخل netns کانتینر است نه روی هاست. این محدودیت ابزار برای هر اپ docker-compose-ای با پورت NAT شده صادق است، نه فقط etebar. تأیید دستی: `git -C <repo> merge-base --is-ancestor <sha> HEAD` روی checkout مشترک (همانی که کانتینر mount می‌کند) هر شش sha را ancestor نشان داد.

## هشدار نادرست

-

## فایل‌های flows

- `docs/etebar/testing/flows/wave-m16.json` — گیت احراز (identity-gate-personnel-no-loop, admin-not-gated).

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- ۱۴۰۵/۰۸/۱۶ موج ۱۶ (ETB-M16): gate ابزار exit 3 (محدودیت docker-proxy، نه sha غلط)؛ flow ها اجرا نشد.
