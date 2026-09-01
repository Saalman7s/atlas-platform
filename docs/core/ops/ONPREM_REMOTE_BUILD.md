# دیپلوی روی سرور تعاونی با build روی خود سرور

> ۱۴۰۵/۰۶/۰۹ — جایگزین روش «build روی لپ‌تاپ، انتقال ایمیج» برای اپ‌های Next.
> اسکریپت: [`scripts/deploy/deploy-onprem-remote.sh`](../../../scripts/deploy/deploy-onprem-remote.sh)

## چرا

لینک شبکه به سرور **حدود ۶ مگابایت بر ثانیه** است (اندازه‌گیری‌شده با انتقال ۸۰۰ مگ).
با روش قدیمی هر دیپلوی یعنی `docker save | ssh | docker load` روی یک ایمیج ۲۰۰ مگ تا
۱ گیگ فشرده — بین ۵ تا ۲۵ دقیقه، **هر بار، حتی برای تغییر یک خط کد**.

با build روی سرور فقط سورس منتقل می‌شود و rsync افزایشی است:

| | build روی لپ‌تاپ | build روی سرور |
|---|---|---|
| انتقال بار اول | ~۱ گیگ ایمیج | ~۵۰۰ مگ سورس |
| انتقال دفعات بعد | **دوباره ~۱ گیگ** | **چند ده کیلوبایت** |
| build | لپ‌تاپ | سرور (۶ هسته) |

## استفاده

```bash
./scripts/deploy/deploy-onprem-remote.sh bazaar
./scripts/deploy/deploy-onprem-remote.sh kalapix
./scripts/deploy/deploy-onprem-remote.sh kalapix-api
./scripts/deploy/deploy-onprem-remote.sh bazaar --no-sync   # سورس تغییر نکرده
./scripts/deploy/deploy-onprem-remote.sh bazaar --yes       # بدون پرسش
```

## ⛔ `kalapix-worker` این‌جا build نمی‌شود

ایمیج پایه‌اش `mcr.microsoft.com/playwright` است که **از سرور در دسترس نیست**
(Docker Hub و MCR هر دو از ایران فیلترند؛ سرور فقط `docker.arvancloud.ir` را دارد).
برای آن همچنان `scripts/deploy/deploy-kalapix-onprem.sh` (build روی لپ‌تاپ + انتقال).

اسکریپت خودش این را تشخیص می‌دهد و با پیام روشن می‌ایستد.

## چه چیزهایی برای این کار لازم بود عوض شود

### ۱. رجیستری ایمیج پایه build-arg شد

Dockerfileها `FROM localhost:5001/node:...` هاردکد داشتند — یعنی nexus لپ‌تاپ، که روی
سرور وجود ندارد؛ و `docker pull node:...` از Docker Hub روی سرور **۴۰۳ Forbidden**
می‌دهد. حالا `ARG BASE_IMAGE_REGISTRY` هست: لپ‌تاپ `localhost:5001`، سرور
`docker.arvancloud.ir` (همان میرری که compose از قبل برای postgres/redis/minio دارد).

### ۲. رجیستری npm واقعاً از build-arg خوانده می‌شود

`ARG NPM_REGISTRY` وجود داشت ولی `docker/.npmrc` مقدار ثابتی داشت، و مرحلهٔ
`pnpm deploy` — برخلاف `pnpm install` — فلگ `--registry` نمی‌گیرد و همیشه سراغ فایل
می‌رفت. این دو بار build را شکست. حالا بعد از `COPY docker/.npmrc` یک
`sed` مقدار را از build-arg می‌نویسد.

### ۳. فایل compose سرور دیگر `docker-compose.prod.yml` نیست

سرور از کپیِ `docker-compose.etebar-onprem.yml` روی نام `docker-compose.prod.yml`
استفاده می‌کرد. ولی گیت هم فایلی به همان نام دارد با محتوای **متفاوت** (نسخهٔ کامل
چنداپه، بدون `bazaar`). همگام‌سازی سورس آن کپی را رونویسی کرد و `up` با
«no such service: bazaar» شکست — بعد از این‌که build چند دقیقه‌ای کامل شده بود.

اسکریپت جدید مستقیم `-f docker-compose.etebar-onprem.yml` می‌دهد و آن غیرمستقیم‌سازی
حذف شد. ضمناً **پیش از** build چک می‌کند سرویس در فایل compose هست.

## 🔴 قواعد ایمنی داخل اسکریپت

- **هرگز `rsync --delete` به ریشهٔ پروژه.** `.env.production` و بک‌آپ‌هایش فقط روی
  سرور زندگی می‌کنند و در مخزن نیستند. یک بار همین اشتباه اعتبارنامه‌های پیامک و
  درگاه پرداخت `etebar` را پاک کرد (از `docker inspect` کانتینر در حال اجرا بازیابی شد).
- **فقط فایل‌های تحت گیت** منتقل می‌شوند (`git ls-files`) — نه `node_modules`، نه
  `.buildcache` (که یک بار ۳.۷ گیگ بی‌فایده روی سرور نشست)، نه `docs`.
  `--ignore-missing-args` لازم است چون `git ls-files` فایل‌های حذف‌شده‌ازدرخت‌کاری را
  هم فهرست می‌کند.
- **چک دیسک پیش از build و پاک‌سازی کش بعدش.** سرور ~۵۰ گیگ آزاد دارد؛ کش build داکر
  روی لپ‌تاپ در یک نشست به ۵۰ گیگ رسید. اگر دیسک سرور پر شود `etebar` می‌خوابد.
- **bring-up همیشه scope شده** به سرویس خواسته‌شده، بدون `--remove-orphans`.
- **در پایان ثابت می‌شود** بقیهٔ سرویس‌ها ری‌استارت نشده‌اند (مقایسهٔ `StartedAt`).

## نکته‌ها

- **CPU:** build چند دقیقه از ۶ هستهٔ سرور را می‌گیرد در حالی که `etebar`، `bazaar` و
  `kalapix` زنده‌اند. تا امروز مشکلی نساخته، ولی وسط ساعت شلوغ فروشگاه دیپلوی نکنید.
- **سرعت npmjs از سرور کند است** (۱۵–۲۵ کیلوبایت بر ثانیه در اولین build، و بعضی
  درخواست‌ها ۱۲–۲۵ ثانیه). بار اول `pnpm install` حدود ۲.۵ دقیقه طول کشید؛ دفعات بعد
  از کش pnpm سرور می‌آید.
- اگر روزی nexus روی خود سرور راه افتاد، `REMOTE_NPM_REGISTRY` در اسکریپت را عوض کنید.
