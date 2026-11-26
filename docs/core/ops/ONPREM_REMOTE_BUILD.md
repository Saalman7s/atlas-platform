# دیپلوی با build روی خود سرور

> ### ⚠️ ۱۴۰۵/۰۹/۰۵ (CORE-M107) — deploy دستی دیگر مسیر اصلی نیست
> deploy ی همه‌ی اپ‌ها (etebar و bazaar روی LXC 201 هم) از **pipeline ی gitea** است: push به `main` ⇒
> `.gitea/workflows/ci.yml` (quality ⇒ build روی forge ⇒ deploy ی خودکار با بکاپ DB، تگ rollback،
> migrate در boot، health و برگشت خودکار). مرجع: [`docs/core/docker/CI.md`](../docker/CI.md) §«deploy از
> pipeline». روال دستی پایین فقط برای عیب‌یابی/اضطرار با CORE است؛ tech01 و دستیارهایش sudo/pve1/compose ی دستی نمی‌زنند.


> ۱۴۰۵/۰۶/۰۹ — جایگزین روش «build روی لپ‌تاپ، انتقال ایمیج» برای اپ‌های Next.
> اسکریپت: [`scripts/deploy/deploy-onprem-remote.sh`](../../../scripts/deploy/deploy-onprem-remote.sh)

## چرا

لینک شبکه به سرور **متفاوت است بسته به مسیر:** روی LAN تعاونی **۴۰.۸ MB/s** (اندازه‌گیری‌شده با انتقال `۲۲GiB`)، و از راه تونل **۰.۹۴ MB/s** (اندازه‌گیری‌شده با `dd` ۲۰۰MiB در ۲۲۳ ثانیه). نتیجهٔ عملی: ۲۲GiB روی LAN حدود ۱۰ دقیقه، از راه تونل حدود ۷ ساعت.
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
./scripts/deploy/deploy-onprem-remote.sh vakil-yar
./scripts/deploy/deploy-onprem-remote.sh payroll
./scripts/deploy/deploy-onprem-remote.sh bazaar --no-sync   # سورس تغییر نکرده
./scripts/deploy/deploy-onprem-remote.sh bazaar --yes       # بدون پرسش
```

### دستورات روی سرور از راه ssh

هر دستوری که روی میزبان on-prem از راه ssh اجرا می‌شود باید با `LC_ALL=C` پیش‌گذاری شود:

```bash
ssh "$REMOTE_HOST" "LC_ALL=C <command>"
```

وگرنه هشدارهای locale ی perl لابه‌لای `stdout` می‌نشینند و همان خروجی‌ای را که
برایش دستور زده‌اید بی‌مصرف می‌کنند. (`kalapix`، بستن فاز ۱۴۰۵/۰۷/۰۶.)

## سه مقصد

یک اسکریپت، سه پروفایل مقصد. هر کدام سرور، فایل compose و محافظ‌های خودش را دارد.

| سرویس‌ها | سرور | فایل compose | نکته |
|---|---|---|---|
| `bazaar` `etebar` `kalapix` `kalapix-api` | تعاونی | `docker-compose.etebar-onprem.yml` | Docker Hub از آن‌جا ۴۰۳ می‌دهد → میرر آروان |
| `vakil-yar` | `pve1` (بنیاد رشد) | `docker-compose.vakilyar-pve1.yml` | RAM تنگ است؛ OOM یعنی خوابیدن ERPNext و گیتا |
| `payroll` | `cloud-server` | `docker-compose.prod.yml` | کنار ai-print و کل استک shaback؛ دیسک تنگ است |

### 🟡 `payroll` یک مسیر **موازی** است، نه جایگزین

راه عادی payroll همچنان build روی لپ‌تاپ و push به `registry.aatilis.ir` است
([`docs/payroll/deployment/CHECKLIST.md`](../../payroll/deployment/CHECKLIST.md)).
این مسیر برای وقتی است که **آپلود به رجیستری کند یا خراب است**: ایمیج با همان تگِ
رجیستری ولی روی خود سرور ساخته می‌شود، پس `pull_policy` پیش‌فرض compose آن را محلی
پیدا می‌کند و هیچ push/pullای رخ نمی‌دهد.

سه چیزی که این مقصد را از دو تای دیگر متفاوت می‌کند و در اسکریپت عمومی شد:

- **`SYNC_EXCLUDES`** — برخلاف تعاونی، مسیر دیپلوی این‌جا یک مخزن گیت واقعی است و
  `docker-compose.prod.yml` رویش **محلی تغییر داده شده** (۵۳ خط که در گیت نیستند:
  `init: true` روی همه‌ی کانتینرها برای جمع‌کردن zombieها، متغیر Zibal، دامنه‌ی پنل).
  rsync بدون این استثنا پاکشان می‌کرد.
- **`COMPOSE_PROFILE`** — سرویس پشت `profiles: ["payroll"]` است؛ بدون
  `COMPOSE_PROFILES` نه `config --services` می‌بیندش نه `up`.
- **`MAX_LOAD_PER_CORE`** — روی ماشینی که از قبل اشباع است اصلاً شروع نمی‌کند.

**منابع این باکس (اندازه‌گیری‌شده ۱۴۰۵/۰۷/۰۱):** ۸ هسته، ۱۲ گیگ رم که ~۵ گیگش آزاد
است، ۱۶ گیگ swap، و ۱۵۶ گیگ دیسک که فقط ~۳۳ گیگ آزاد دارد (۷۹٪ پر). پس کف دیسک ۲۲
گیگ است (نه ۱۵)، کف رم ۲.۵ گیگ، و هیپ Node روی ۳۰۷۲ مگ سقف می‌خورد.

> ⚠️ **بار پایه‌ی این سرور از Docker نمی‌آید.** سایت PHP فروشگاه
> (`/www/wwwroot/o2-market.ir`، روی lsphp خارج از داکر) به‌تنهایی می‌تواند هر ۸ هسته
> را اشباع کند — در اولین اجرای این پروفایل بار ۱ دقیقه‌ای روی ۲۴ بود در حالی که
> مجموع CPU همه‌ی کانتینرها زیر ۲۰٪ بود. اگر گارد بار جلوی build را گرفت، اول
> `ps -eo pcpu,args --sort=-pcpu | head` را ببینید؛ احتمالاً داکر مقصر نیست.

> **CPU را نمی‌شود سقف گذاشت.** BuildKit با درایور پیش‌فرض `--cpu-quota` و `--memory`
> را بی‌صدا نادیده می‌گیرد (آزموده شد). تنها محافظ واقعی همان گارد بار است — یعنی
> «شروع نکن»، نه «آهسته برو».

## ⛔ `kalapix-worker` این‌جا build نمی‌شود

ایمیج پایه‌اش `mcr.microsoft.com/playwright` است. بدون DNS resolvers مناسب
(`178.22.122.101`، `185.51.200.1` یا مشابهی) روی سرور دسترسی ندارد.
با DNS شکن، `docker pull` روی ۱۴۰۵/۰۷/۰۵ تست‌شده و موفق بود.
اگر سرور این resolver‌ها را داشته باشد، build روی آن ممکن است؛ وگرنه برای آن
همچنان `scripts/deploy/deploy-kalapix-onprem.sh` (build روی لپ‌تاپ + انتقال).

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

### ۳. فایل compose سرورِ تعاونی دیگر `docker-compose.prod.yml` نیست

> فقط دربارهٔ مقصد تعاونی است. روی `cloud-server` فایل درست **همان**
> `docker-compose.prod.yml` است — ولی نسخهٔ سرورش محلی تغییر کرده، برای همین
> در `SYNC_EXCLUDES` آن پروفایل آمده.

سرور تعاونی از کپیِ `docker-compose.etebar-onprem.yml` روی نام `docker-compose.prod.yml`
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
