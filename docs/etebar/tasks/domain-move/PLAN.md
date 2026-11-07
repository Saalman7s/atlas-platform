# etebar / انتقال دامنه — `etebar.tavonigas.ir` ← `tavonigas.ir`

> مدیر: ETB-M1 · خواسته‌ی سعید ۱۴۰۵/۰۷/۲۵: «دامنه اصلی tavonigas.ir باشد به جای etebar.tavonigas.ir … لاگین هم
> همین … وردپرس قبلی روی aaPanel سرور ابری آرشیو و حذف شود … etebar.tavonigas.ir دیگر لازم نیست فعلاً».
> **همه‌ی گام‌های این سند production یا برگشت‌ناپذیرند ⇒ هر گام با تأیید صریح سعید.**

## واقعیت‌های سنجیده (پیشاهنگ، ۱۴۰۵/۰۷/۲۵ — دوباره نسنج)

| | |
|---|---|
| مسیر فعلی | ArvanCloud (CDN، TLS عمومی) → `188.210.79.208` → تونل WireGuard به هاب cloud-server → LXC 201 `tavoni`، nginx روی خود LXC با گواهی self-signed مبدأ (`aatilis_ops/اسناد/فنی/تعاونی گاز/docs/01-infrastructure/دسترسی-و-تونل.md`) |
| اپ | `docker-compose.etebar-onprem.yml:42` ← `ETEBAR_NEXTAUTH_URL` (مقدار فقط روی سرور، `.env.production`). منطق چنددامنه‌ای در کد اعتبار پیدا نشد |
| ارجاع‌های مخزن | `README.md:7,275` · `docs/core/ops/ETEBAR_ONPREM.md:115–128` · `scripts/deploy/clear-nginx-cache.sh:40` |
| وردپرس قدیمی | cloud-server `193.151.145.132` (aaPanel، ~۶۰ سایت). `tavonigas.ir` در `domains-cloud-server.txt:61`؛ `new.tavonigas.ir` در حادثه‌ی ۱۴۰۵/۰۵/۲۹ وب‌شل داشت و قرنطینه شد (`aatilis_ops/اسناد/فنی/مدیریت سرور/1405-05-29 …themefour.md`) |

## گام‌ها

| # | گام | برگشت‌پذیر؟ | نکته |
|---|---|---|---|
| ۰ | سنجش: رکوردهای DNS فعلی `tavonigas.ir` در Arvan (به‌خصوص **MX/ایمیل** روی میل‌سرور cloud-server)، کال‌بک درگاه زیبال و دامنه‌ی ثبت‌شده‌ی پذیرنده، لینک‌های پیامک | فقط خواندن | اگر ایمیل `@tavonigas.ir` فعال است، MX دست نخورد |
| ۱ | آرشیو سایت‌های `tavonigas.ir` و `new.tavonigas.ir` روی cloud-server: فایل‌ها + dump دیتابیس + vhost، به مقصد پشتیبان سرور دفتر، با checksum | بله | آرشیو `new.` آلوده است ⇒ برچسب «آلوده — باز نشود» |
| ۲ | nginx ی LXC 201: `server_name tavonigas.ir www.tavonigas.ir`؛ `etebar.tavonigas.ir` → ۳۰۱ به apex | بله | |
| ۳ | env اپ: `NEXTAUTH_URL=https://tavonigas.ir` + بازسازی/ری‌استارت کانتینر | بله | کاربران یک‌بار از نو وارد می‌شوند (کوکی دامنه‌ی قبلی) |
| ۴ | Arvan: apex و `www` ← همان مبدأ `188.210.79.208`، TLS | بله | |
| ۵ | زیبال/زحل/پیامک: دامنه‌ی تازه در پنل پذیرنده و کال‌بک | بله | بی این، پرداخت خرید سهم می‌شکند |
| ۶ | **حذف** دو سایت از aaPanel (فایل، DB، vhost) | **خیر** | فقط بعد از گام ۱ و سنجش سلامت آرشیو |
| ۷ | مخزن: ارجاع‌ها، `clear-nginx-cache.sh`، `ETEBAR_ONPREM.md`، اسناد تعاونی در aatilis_ops | بله | |
| ۸ | بعد از دوره‌ی گذار: حذف رکورد/ری‌دایرکت `etebar.` | خیر (لینک‌های قدیمی می‌شکنند) | |

## تصمیم‌های سعید (۱۴۰۵/۰۷/۲۵) — جای گام‌های بالا را می‌گیرد

- **زمان:** «همه را الان انجام بده».
- **`etebar.tavonigas.ir`:** کسی استفاده نکرده (پرسنل با فایل import شدند، اطلاع‌رسانی به آن نشانی نشده) ⇒ دوره‌ی گذار/۳۰۱ لازم نیست؛ حذف.
- **ایمیل `@tavonigas.ir`:** استفاده نمی‌شود ⇒ MX نگه‌داشتن لازم نیست.
- **`new.tavonigas.ir`:** حذف (بی آرشیو).
- **`tavonigas.ir` (وردپرس):** آرشیو قابل‌بازگردانی (مثلاً Duplicator — روی سایت‌ها داریم) با دیتابیس، **دانلود روی هارد اکسترنال**؛ بعد از اتمام بکاپ به سعید خبر بده تا **خودش** از پنل aaPanel کامل حذف کند (گام ۶ با سعید است، نه با عامل).
- اطلاعیه‌های رسمی تعاونی همین حالا اعضا را برای خرید سهم به `https://tavonigas.ir` می‌فرستند ⇒ apex باید زود به اعتبار برسد.

## اجرا (۱۴۰۵/۰۷/۲۵، ETB-M1)

| گام | وضعیت |
|---|---|
| nginx ی LXC 201 (`/etc/nginx/sites-available/etebar.conf`) | ✅ `server_name tavonigas.ir www.tavonigas.ir` اضافه شد (پشتیبان: `/root/etebar.conf.bak-1405-07-25`). ⏳ برداشتن `etebar.`/`panel.` و `_` — بعد از ری‌استارت سشن، اجازه‌ی نوشتن ریموت رد شد |
| env | ✅ `/opt/atlas-stack/.env` ← `ETEBAR_NEXTAUTH_URL=https://tavonigas.ir` (پشتیبان `backup/.env.bak-1405-07-25-domain`)، `sudo docker compose up -d etebar`، در کانتینر سنجیده شد |
| Arvan | ✅ سعید: فقط `@` و `www` به سرور تعاونی؛ بقیه‌ی رکوردها و ایمیل پاک شد. `www` → ۳۰۱ به apex. curl صفحه‌ی چالش ضدربات آروان را می‌گیرد («Transferring to the website…») — آزمون واقعی با مرورگر |
| کال‌بک زیبال | از `NEXTAUTH_URL` ساخته می‌شود (`apps/etebar/app/api/shares/purchase/route.ts:196`) ⇒ خودکار. ⏳ اگر پنل زیبال دامنه‌ی پذیرنده را چک کند، `tavonigas.ir` آنجا ثبت شود |
| آرشیو وردپرس | cloud-server `/www/backup/archive-tavonigas.ir-14050725/`: `sql_tavonigas_ir.sql.gz` (۳۰MB، ۱۶۲ جدول، dump کامل از `wp db export`)، `tavonigas.ir-files.tar.gz` (۱٫۹۸GB)، vhost nginx، `SHA256SUMS` — ✅ سنجیده: `gzip -t` هر دو OK، ۵۸٬۷۸۷ مدخل tar؛ sha256 فایل‌ها `0b71d954…`، SQL `577ff471…`. بازگردانی: untar در `/www/wwwroot/` + import SQL (prefix `wp_sa_`) |
| `new.tavonigas.ir` | سایتش روی cloud-server دیگر نیست؛ فقط vhost های `.bak-*` و گواهی LE در `/www/server/panel/vhost/` |
| هارد اکسترنال | به **سرور دفتر** (server01) وصل است، نه pve1 تعاونی ⇒ انتقال کار نقش «مدیر — سرور دفتر» است (قرارداد: فقط او به میزبان دست می‌زند) |
