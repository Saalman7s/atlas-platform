# PID 1 Zombie Process Reaping — حل شد ۲۰۲۶-۰۷-۲۷

## علامت

سرور production (میزبان اشتراکی `193.151.145.132` که هم `atlas-platform` و هم `shaback` روی آن اجرا می‌شوند) بعد از چند روز uptime، load average غیرمنتظره بالا نشان می‌داد (تا ۳۰+ روی ۸ هسته) و درخواست‌های HTTP معمولی (حتی صفحه‌ی اصلی چاپیکا) ۱۳-۲۰ ثانیه طول می‌کشیدند. در بررسی، ده‌ها/صدها zombie process (`<defunct>`) پیدا شد که هرگز reap نمی‌شدند:

```bash
ps -eo pid,ppid,stat,cmd | awk '$3 ~ /Z/'
ps -eo ppid,stat | awk '$2 ~ /Z/ {print $1}' | sort | uniq -c | sort -rn
```

بعد از ۸ روز uptime:

| تعداد zombie | کانتینر | نوع child |
|---|---|---|
| ۱۷ | `atlas-ai-print-prod` | `node` |
| ۴۵ | `atlas-payroll-prod` | `node` |
| ۶۲ | `shaback-chatwoot-app-prod` (Ruby/puma) | `wget` |
| ۱۶ | `shaback-web-prod` | `node` |

## علت واقعی

هر دو مونوریپو (`atlas-platform` و `shaback`) کانتینرهایشان را طوری می‌سازند که فرآیند اصلی برنامه (Node.js standalone server، Next.js، یا Ruby puma) مستقیماً **PID 1** کانتینر باشد — معمولاً از طریق `exec node dist/main.js` در انتهای `entrypoint.sh`. این یک مشکل معروف داکر است: **PID 1 داخل کانتینر مسئولیت‌های ویژه‌ی init process لینوکس (از جمله `wait()` روی هر فرزند reparent‌شده) را ندارد**، مگر این‌که صراحتاً برایش کد نوشته شود. Node.js/Ruby به‌طور پیش‌فرض این کار را نمی‌کنند.

نتیجه: هر بار برنامه یک subprocess (`node`, `wget`, یا هر CLI دیگر) spawn می‌کند و parent مستقیمِ آن زودتر از فرزند از بین می‌رود، آن فرزند به PID 1 (یعنی خودِ برنامه) reparent می‌شود. وقتی آن فرزند هم تمام می‌شود، exit status‌اش هرگز توسط کسی `wait()` نمی‌شود چون PID 1 برنامه‌ای است، نه یک init واقعی — و برای همیشه به‌صورت zombie در جدول process کرنل می‌ماند.

این فقط یک نشتی منابع «بی‌خطر» نیست: چون zombieها entry در جدول PID کرنل اشغال می‌کنند، تجمع طولانی‌مدت (هفته‌ها بدون restart) می‌تواند نهایتاً به exhaustion جدول PID برسد — که **کل سرور** (همه‌ی سایت‌ها و پروژه‌های میزبانی‌شده، نه فقط یک اپ) را می‌خواباند.

> نکته: این مسئله علتِ مستقیمِ اسپایک‌های load average ۳۰+ که در این سرور دیده شد **نبود** — آن اسپایک از رقابت CPU بین ده‌ها سایت وردپرسی دیگر روی همین سرور اشتراکی بود (خارج از کنترل این مونوریپوها). اما نشتی zombie یک ریسک واقعیِ جداگانه بود که همزمان کشف شد و باید مستقل فیکس می‌شد.

## راه‌حل

اضافه کردن `init: true` به هر سرویسِ اپلیکیشن (نه سرویس‌های زیرساخت مثل postgres/redis/minio که image رسمی‌شان از قبل init درست دارد) در `docker-compose.prod.yml`. این فلگ built-in داکر است و از [`tini`](https://github.com/krallin/tini) به‌عنوان یک init process سبک بین PID namespace کانتینر و فرآیند اصلی استفاده می‌کند — بدون نیاز به تغییر Dockerfile یا rebuild ایمیج:

```yaml
services:
  ai-print-api:
    container_name: atlas-ai-print-api-prod
    init: true   # ← این خط
    ...
```

اعمال شد روی:
- **atlas-platform**: `etebar`, `payroll`, `mizban`, `ai-print`, `ai-print-api`, `aatilis-panel`
- **shaback**: `backend`, `celery-worker-publish`, `celery-worker-stats`, `celery-beat`, `celery-flower`, `frontend`, `chatwoot-app`, `chatwoot-sidekiq`

بعد از `docker compose up -d --no-deps <service>` روی کانتینرهای در حال اجرا (recreate، نه rebuild ایمیج)، تعداد zombie روی کل سرور صفر شد:
```bash
ps -eo stat | grep -c Z   # → 0
```

## قاعده‌ی کلی برای سرویس‌های جدید

هر سرویس جدیدی که در `docker-compose.prod.yml` (هر مونوریپو) اضافه می‌شود و entrypointش با `exec node ...` / `exec ruby ...` / معادل آن به یک زبان دیگر تمام می‌شود، باید از ابتدا `init: true` داشته باشد — چه امروز subprocess اسپاون کند چه نه، چون این رفتار می‌تواند از یک dependency ترنزیتیو (مثلاً یک لایبرری که داخلی `exec`/`spawn` می‌زند) هم بیاید، نه فقط کد مستقیم اپ.
