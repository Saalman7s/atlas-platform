# بارگذاری تصویر توسط اپراتور — استقرار و دسترسی از فیبر (KPX-M8)

> نوشته‌ی مدیر `KPX-M8`، ۱۴۰۵/۰۷/۳۰. وضعیت: **طرح — هیچ‌چیز روی production یا میزبان اجرا نشده.**
> مرجع زیرساخت: `aatilis_ops/اسناد/فنی/سرور دفتر/docs/02-services/kalapix.md` و `facts.md` (بخش «کانتینرهای dev از فیبر»).

## آنچه ساخته شد (روی main، در dev تأییدشده)

| کامیت | چه |
|---|---|
| `c8e1aadd` | اپراتور تصویر خودش را تأیید می‌کند (`POST /api/kalapix/images/<id>/verify`، فقط با regex دقیق)؛ فیلتر `store=<دامنه>` برای فهرست کالاهای بدون تصویر؛ انتخابگر فروشگاه (پیش‌فرض اکسیژن) و دکمه‌ی «تأیید» در صفحه‌ی `missing-images` |
| `69fd02d9` | رفع شکستن build در `verify()` (null-check پیش از خواندن `image.source`) |

تصمیم سعید (۱۴۰۵/۰۷/۳۰، PMO-M19): OPERATOR هم بارگذاری می‌کند هم تأیید؛ ADMIN فقط برای مدیریت (همگام‌سازی ووکامرس، ثبت کاربر). کارت ۳۶ به‌روز شد.

تأیید زنده (dev، با داده‌ی ساختگی که پاک شد): آپلود OPERATOR ← ۲۰۱ و `verified=false`؛ verify ← `ok:true` و `verified=true`؛ `replace` و `sites/*` ← ۴۰۳؛ بدون session ← ۴۰۱؛ id غیرعددی ← ۴۰۳؛ `store=o2-market.ir` ← شمار API = شمار SQL؛ مقدار تزریقی ← ۲۰۰ خالی.
**اثبات‌نشده:** شمار واقعی ۱٬۸۷۳ (دیتابیس dev داده ندارد؛ forge از اینجا در دسترس نیست) و رفتار روی داده‌ی production.

## ⚠️ نکته‌ی مهم برای تصمیم: تأیید ⇒ ارسال به ووکامرس

`verify()` ردیف `sync_statuses` را `pending` می‌کند. روی production `kalapix-worker` بالاست (پنج صف) و آن ردیف را به **ووکامرس زنده‌ی اکسیژن** می‌فرستد. یعنی بعد از استقرار، **هر تأیید اپراتور یک نوشتن واقعی روی فروشگاه است**. این همان هدف است («در ووکامرس ثبت شود») ولی غیرقابل‌برگشتِ بی‌صدا نیست: خطای اپراتور را باید با جایگزینی/لغو اصلاح کرد.

## ۱) استقرار روی LXC 101 `kalapix` (192.168.2.20)

- تفاوت با production: ایمیج‌های فعلی از `7c524b07` ساخته شده‌اند (نقش OPERATOR و worklist پایه را دارند). فقط دو کامیت بالا اضافه می‌شود. **اسکیمای Prisma دست نمی‌خورد ⇒ مهاجرت دیتابیس ندارد.**
- ایمیج‌های لازم: `kalapix-api` و `kalapix` (اپ). `kalapix-worker` و `minio`/`postgres`/`redis` و `bazaar-app` (آوین) **دست‌نخورده**.
- روال (از رانبوک): بیلد روی لپ‌تاپ نه روی سرور (پهنای‌باند ۲۰۰ KB/s) ⇒ `docker buildx bake` برای `kalapix-api kalapix` با تگ کامیت ⇒ انتقال روی LAN ⇒ `docker load` داخل LXC 101 ⇒ `cd /data/kalapix && docker compose up -d kalapix-api kalapix`. تگ‌ها عیناً `registry.aatilis.ir/atlas/<name>:latest` با `pull_policy: never`.
- برگشت: نگه‌داشتن ایمیج قبلی با تگ `:prev` پیش از `load`؛ برگشت = تگ دوباره و `up -d` همان دو سرویس.
- سنجش بعد از استقرار: `GET /api/health`؛ ورود OPERATOR و دیدن فهرست؛ **بدون آپلود واقعی**، مگر خود سعید یک کالای آزمایشی مشخص کند.
- خط‌قرمزها: `kalapics.ir` به تعاونی می‌رود و primary نیست (خط‌قرمز ۲)؛ تعاونی و DNS دست‌نخورده. **اجرا فقط پس از تأیید مستقیم سعید و خواندن AGENTS.md سرور دفتر در همان لحظه.**

## ۲) دسترسی اپراتور از فیبر (بدون سرور ابری) — طرح، اجرا نشده

**یافته‌ی کلیدی:** «فیبر» اینجا یعنی **LAN مودم فیبر `192.168.1.0/24`**، که میزبان `server01` با `wlp0s20f3` روی آن `192.168.1.5` (DHCP) دارد. اپراتورِ روی فیبر مستقیم به `192.168.1.5` می‌رسد؛ **TLS عمومی، CGNAT و IP ثابت عمومی لازم نیست** (همه‌ی IP عمومی فیبر `31.171.x` پشت CGNAT است ⇒ دسترسی از اینترنت با پورت‌فوروارد عملی نیست مگر ISP IP عمومی بدهد — مورد جدا).

الگوی آماده در همان زیرساخت هست: `scripts/fiber-dnat-install.sh` (dev ⇒ `192.168.2.11`) و `scripts/wpdev-fiber-dnat-install.sh` (زنجیره‌ی جدا برای مقصد دیگر). طرح:

| | |
|---|---|
| ورودی | بسته‌ی وارد از `wlp0s20f3` به `192.168.1.5:3020` (پورت خارجی پیشنهادی؛ باید آزاد بودنش سنجیده شود، چون `3000:3099` در بازه‌ی DNAT ی dev است ⇒ **تداخل ممکن**، پس پورت خارج از ۳۰۰۰–۳۰۹۹ مثل `3120` امن‌تر است) |
| مقصد | `192.168.2.20:3000` (`kalapix-app`) |
| زنجیره | `KALAPIX_FIBER_DNAT` / `KALAPIX_FIBER_FWD` جدا (مثل `WPDEV_*`)، یک یونیت `kalapix-fiber-dnat.service` (`oneshot`، idempotent) + دستور `flush` برای برگشت |
| SNAT | لازم نیست — gw ی LXC 101 همین میزبان است (۱۹۲.۱۶۸.۲.۸) |
| بیرون ماندن | `9000` (S3 MinIO) و DB/Redis **باز نشوند**؛ فقط پورت اپ |
| TLS | HTTP ساده روی LAN فیبر کافی است؛ برای HTTPS: گواهی خودامضا یا نام داخلی با dnsmasq — **تصمیم سعید** |
| نام | `http://192.168.1.5:3120` یا یک `host-record` در dnsmasq روی `192.168.1.5` (الگوی `wpdev-dns-update.sh`)؛ رزرو DHCP برای `192.168.1.5` روی مودم فیبر **هنوز کار سعید است** و بدون آن آدرس ممکن است عوض شود |
| `NEXTAUTH_URL` | ⚠️ تله‌ی شناخته‌شده: next-auth v4 مقدار ثابت می‌خواهد؛ باید `NEXTAUTH_URL=http://192.168.1.5:3120` (یا نام داخلی) در `.env` ی LXC 101 باشد وگرنه لاگین از فیبر کار نمی‌کند (همان مشکل پنل 3019) |
| ابزار سنجش | تست مثبت فقط از یک کلاینت واقعی روی `192.168.1.0/24` ممکن است (`curl http://192.168.1.5:3120/api/health`)؛ از خود میزبان `000` می‌دهد و نشانه‌ی خرابی نیست |

**اجرا کار CORE است** (مدیر سرور دفتر). فهرست دستورها را بعد از تأیید سعید به او می‌دهم؛ خودم به میزبان دست نمی‌زنم.

## ۳) ایرادهای جانبی پیدا‌شده (کارت‌نشده)

1. `DEV_LOGINS.md` رمز `operator123` (۱۱ نویسه) را می‌دهد ولی `/api/users` و `seed-admin.ts` حداقل ۱۲ نویسه می‌خواهند.
2. `apps/kalapix` و `kalapix-api` برای `@prisma/kalapix-client` `node_modules` جدا دارند (چهارمین علت crash ی dev؛ در `AGENTS.md` ثبت شود).
3. دیتابیس dev بدون تاریخچه‌ی migration بود (با `migrate resolve --applied` پایه‌گذاری شد، بدون DDL).

## نتیجه‌ی استقرار (KPX-M8-2، ۱۴۰۵/۰۷/۳۰ — انجام‌شده)

استقرار `c8e1aadd` + `69fd02d9` (`HEAD` = `9d690cc3`) روی LXC 101 با تأیید مستقیم سعید انجام شد. فقط `kalapix-api` و `kalapix` (اپ) جایگزین شدند؛ `kalapix-worker`، `postgres`، `redis`، `minio`، `bazaar-*` و `vakil-yar-*` دست‌نخورده ماندند.

### ایمیج‌ها — پیش و پس

| سرویس | قبل (`:latest`/`:prev`) | پس (`:latest`) |
|---|---|---|
| `kalapix-api` | `799aad84693f` (بیلد `7c524b07`، ۴۵۶MB) | `8212d7628ea6` (بیلد `9d690cc3`، ۳۸۱MB) |
| `kalapix` (app) | `194f784f072c` (بیلد `7c524b07`، ۴۱۹MB) | `edd381b02779` (بیلد `9d690cc3`، ۲۱۸MB) |

ایمیج‌های قبلی با تگ `:prev` روی همان IDها نگه داشته شدند (برگشت زیر).

### بیلد و انتقال

- بیلد از یک `git archive HEAD` **تمیز** (نه از working tree مشترک) در `~/tmp/kpx-m8-deploy-export` روی خودِ کانتینر dev (`LXC 103`)، نه روی `server01` (طبق هشدار پهنای‌باند رانبوک) — این کانتینر هم Nexus محلی (`localhost:8081`) دارد و هم به `registry.npmjs.org` مستقیم و سریع می‌رسد:
  ```bash
  TAG=9d690cc3 REGISTRY=registry.aatilis.ir/atlas \
    docker buildx bake --allow=network.host -f docker/docker-bake.hcl kalapix-api kalapix
  ```
  مدت کل بیلد ≈ ۳ دقیقه و ۲۰ ثانیه. یک خطای غیرمخرب هنگام export کش محلی (`.buildcache/*`) رخ داد (race روی لایه‌ی مشترک بین دو target موازی) — فقط کش دیسک را دست‌نخورده گذاشت؛ خودِ ایمیج‌ها در daemon کامل و سالم بودند (تأییدشده با `docker images`/`docker inspect`).
- انتقال با `docker save ... | ssh server01 'pct exec 101 -- docker load'` مستقیم (بدون فایل واسط) — ۱۴ ثانیه، هر چهار تگ (`9d690cc3` و `latest` برای هر سرویس) لود شد.

### سنجش بعد از استقرار

- `docker compose up -d --no-deps kalapix-api kalapix`: هر دو `Recreate`/`Started` بدون لمس بقیه‌ی سرویس‌ها.
- `StartedAt`: فقط `kalapix-app` و `kalapix-api` زمان تازه دارند؛ `kalapix-worker`/`postgres`/`redis`/`minio` و `bazaar-*`/`vakil-yar-*` همان زمان قبل از دیپلوی را دارند — دست‌نخورده.
- لاگ‌ها تمیز: `kalapix-api` همه‌ی روت‌ها (از جمله `Mapped {/api/v1/images/:id/verify, POST} route`) را map کرد و «Nest application successfully started» داد؛ `kalapix-app` با «Ready in 0ms» بالا آمد. بدون exception.
- `kalapix-api` به `healthy` رسید؛ `kalapix-app` با `GET /api/health` → `200 {"status":"ok","app":"kalapix"}` و `GET /login` → `200`.
- **بدون session**، `POST /api/kalapix/images/1/verify` → `401 {"ok":false,"error":"برای این عملیات باید وارد شوید"}` — بدون نوشتن داده، طبق خواسته‌ی کارت.
- `GET /api/kalapix/products?hasImage=false&store=...` با کاربر واقعی production **اجرا نشد** — کارت گفته بود فقط اگر یک خواندن احرازشده‌ی امن با کاربر موجود ممکن باشد، وگرنه رد شود؛ ساختن/استفاده از credential کاربر production بیرون از دامنه‌ی این کارت بود، پس رد شد.
- شمار ردیف `_prisma_migrations` قبل و بعد: **۶** — بدون مهاجرت.
- `docker ps` کامل بعد از دیپلوی با قبل یکسان است جز دو کانتینر بالا.

### برگشت (در صورت نیاز)

```bash
ssh server01 "LC_ALL=C pct exec 101 -- bash -c 'docker tag registry.aatilis.ir/atlas/kalapix-api:prev registry.aatilis.ir/atlas/kalapix-api:latest && docker tag registry.aatilis.ir/atlas/kalapix:prev registry.aatilis.ir/atlas/kalapix:latest && cd /data/kalapix && docker compose up -d --no-deps kalapix-api kalapix'"
```

### ⚠️ یافته‌ی جانبی — بی‌ربط به این دیپلوی

`atlas-redis-prod` (پروژه‌ی `vakil-yar`، کانتینر جدا در `/data/vakil-yar/docker-compose.prod.yml`) از **۱۴۰۵/۰۷/۲۳ (۲۰۲۶-۱۰-۱۵)** در حلقه‌ی crash است: `*** FATAL CONFIG FILE ERROR *** 'requirepass' wrong number of arguments` — یعنی `REDIS_PASSWORD` در `.env` آن خالی/نامقداردهی‌شده. تا این لحظه **۱۲٬۱۸۶ بار** ریستارت شده. این **پیش از این دیپلوی هم همین‌طور بود** (در baseline اول هم `Restarting` بود) و این کارت آن را لمس نکرد — خارج از دامنه‌ی `KPX-M8-2` (که فقط `kalapix-api`/`kalapix` را مجاز می‌داند)، ولی چون روی همان LXC 101 است و احتمالاً `vakil-yar-app` را بی‌کش/بی‌صف نگه می‌دارد، گزارشش اینجا لازم بود. نیاز به کارت جدا دارد.
