# دیپلوی KalaPix روی سرور on-premise تعاونی

> **اصل: LXC 101 (CORE-M54).** کالاپیکس از ۱۴۰۵/۰۸/۱۳ روی LXC 101 ی سرور دفتر اجرا می‌شود، نه forge — بقیهٔ این سند مقصد forge را تاریخی توصیف می‌کند؛ رجوع: [`CUTOVER_LXC101_KPX-M9.md`](CUTOVER_LXC101_KPX-M9.md) (CORE-M95 کارت ۰۶ب، بازنویسی کامل این سند کار این کارت نیست).

> ---
> ## 🔴 ۱۴۰۵/۰۷/۱۰ (2026-10-01) — `scripts/deploy/deploy-kalapix-onprem.sh` روی میزبان اشتباه است
>
> این اسکریپت هنوز پیش‌فرضش (متغیرهای `SSH_HOST`/`REMOTE_DIR`) **LXC تعاونی قدیمی** است.
> کالاپیکس از ۱۴۰۵/۰۷/۰۵ روی **`forge` (VM 210)** است. اسکریپت را **اجرا نکن** —
> مراجع به [`docs/kalapix/tasks/dev/cards/41.md`](../tasks/dev/cards/41.md) برای روش درستی.
> ---

> ---
> ## ⚠️ ۱۴۰۵/۰۷/۰۵ — سرور تعاونی روی Proxmox بازچینش شد. مرز مالکیت عوض شد.
>
> `server01-tavonigas` (اوبونتوی تک‌ماشین) **وجود ندارد**. جایش `pve1` است، یک نود
> Proxmox VE 9.2 روی `192.168.100.10`، با **دو مهمان و یک مرز مالکیت صریح**:
>
> | مهمان | مالک | چه چیزی اینجاست | بکاپ به |
> |---|---|---|---|
> | **LXC 201 `tavoni`** — `192.168.100.70` | **تعاونی** | `etebar`، نسخهٔ تعاونیِ `bazaar`، postgres، redis، minio | استخر `tank/tavoni` |
> | **VM 210 `forge`** — `192.168.100.71` | **سعید (شخصی)** | `kalapix` + API + worker، نسخهٔ شخصیِ `bazaar` («آیه»)، رجیستری، build | استخر `tank/shakhsi` |
>
> **قاعده: شخصی روی شخصی، تعاونی روی تعاونی.** استخر تعاونی عمداً رمزنگاری نشده
> (تا بکاپشان بعد از قطعی برق خودکار برگردد)؛ سورس و کش build سعید روی دیتاست
> رمزنگاری‌شدهٔ `tank/shakhsi/secure` است. هیچ سورس یا رمزی از سعید روی LXC تعاونی
> نمی‌ماند — `/opt/atlas-platform` و `.env.production` از آنجا پاک شدند و فقط
> ۱۹ کلیدِ خودِ تعاونی باقی است.
>
> **alias های SSH دوباره کار می‌کنند** (`tavonigas-remote`، `tavonigas-local`،
> `etebar-tavonigas`) ولی حالا به **LXC تعاونی** می‌روند. تونل `wg1` / `10.0.1.1`
> **حذف شده**. میزبان Proxmox با `tavonigas-pve-remote` و VM شخصی با `forge-remote`.
>
> **مرجع کامل:** `aatilis_ops/اسناد/فنی/تعاونی گاز/docs/01-infrastructure/دسترسی-و-تونل.md`
> و `docs/00-overview/facts.md` همان پوشه.
>
> ⚠️ `ATLAS_ONPREM_REMOTE_DIR` پیش‌فرضش `/home/atlas/projects/atlas-platform` است و
> استقرار سورس را همان‌جا rsync می‌کند — یعنی **مونوریپو را به LXC تعاونی برمی‌گرداند**
> و آن جداسازی را باطل می‌کند. مقصد درست: build روی `forge` و پوش به رجیستری
> `192.168.100.71:5000`، و تعاونی فقط ایمیج بکشد.
> ---

> ### مقصد کالاپیکس عوض شد: VM شخصی، نه میزبان تعاونی
>
> از ۱۴۰۵/۰۷/۰۵ کالاپیکس **روی VM 210 `forge`** اجرا می‌شود — فضای شخصی سعید،
> نه جایی که سرویس‌های تعاونی هستند. دلیلش خواست صریح سعید بود: کد و دادهٔ او
> نباید روی LXC بی‌رمزِ تعاونی بنشیند.
>
> | | |
> |---|---|
> | مسیر استک | `/data/kalapix/` روی VM (دیسک `tank/shakhsi`، **نه SSD**) |
> | دامنه | `kalapics.ir` — از nginx تعاونی به `192.168.100.71:3000` پراکسی می‌شود |
> | دیتابیس | postgres **مستقل خودش** در همان VM، `kalapix_db` با ۲۳ جدول |
> | redis / minio | مستقل، هیچ‌کدام با تعاونی مشترک نیست |
> | تصاویر | **۲۴ گیگ، ۱۵۲٬۹۴۹ فایل** روی `/data/minio` با bind mount |
> | بکاپ | `vzdump` شبانه ۰۳:۳۰ → `tank/shakhsi/backup`، به‌علاوهٔ اسنپ‌شات ZFS روزانهٔ دیسک داده |
>
> `kalapics.ir` از nginx **تعاونی** رد می‌شود چون تک IP عمومی پورت ۴۴۳ را به آنجا
> فوروارد می‌کند. فقط پراکسی است؛ هیچ دادهٔ کالاپیکس روی LXC تعاونی نمی‌ماند.
>
> #### سه چیزی که این مهاجرت آشکار کرد
>
> **۱. MCR از ایران بسته نیست.** با DNS شکن (`178.22.122.101`، `185.51.200.1`)
> `docker pull mcr.microsoft.com/playwright` کامل شد. جملهٔ `ONPREM_REMOTE_BUILD.md`
> دربارهٔ اجبار build روی لپ‌تاپ **منقضی است** — هر سه ایمیج روی خود سرور ساخته شدند.
>
> **۲. `Dockerfile.kalapix-worker` مسیر `localhost:5001` را هاردکد کرده** و
> `BASE_IMAGE_REGISTRY` را نادیده می‌گیرد، پس build روی سرور با `connection refused`
> می‌شکند. `docker/prod/Dockerfile` اصلی پارامتری‌اش کرده. فقط نسخهٔ استقرار روی VM
> وصله شد؛ **خود فایل در مخزن اصلاح نشده**.
>
> **۳. `docker compose build` روی سرویس بدون بخش `build:` یک no-op موفق است.**
> ساختن کالاپیکس از `docker-compose.etebar-onprem.yml` کد خروج صفر می‌دهد و هیچ
> ایمیجی نمی‌سازد. تعریف build کالاپیکس در `docker-compose.prod.yml` است.
> **کد خروج صفر اثبات ساخته شدن نیست — خود ایمیج و مهر زمانی‌اش را چک کن.**
>
> دو باگ کد هم که مهاجرت آشکارشان کرد (هر دو از قبل در کد بودند و محیط لپ‌تاپ
> پنهانشان می‌کرد) در `aatilis_ops/.../docs/05-runbook/open-issues.md` بند ۳ ثبت شده‌اند.


> **تاریخ اولیه:** ۱۴۰۵/۰۶/۰۹ (2026-08-31)
> **تغییر مقصد:** پروداکشن کالاپیکس قرار بود روی «بنیاد رشد» برود
> (`ROADMAP.md` فاز ۸). به تصمیم سعید مقصد به همین سرور تعاونی
> (`server01-tavonigas`) تغییر کرد — همان سروری که `etebar` و `bazaar` رویش زنده‌اند.
>
> این سند تا پیش از این وجود نداشت: فاز ۸ فقط کد و build ایمیج را پوشش می‌داد و
> دستور دیپلوی جایی نوشته نشده بود. اسکریپت خودکارش:
> [`scripts/deploy/deploy-kalapix-onprem.sh`](../../../scripts/deploy/deploy-kalapix-onprem.sh)
>
> ⚠️ **alias دسترسی عوض شد.** تا ۱۴۰۵/۰۶/۲۲ دستورهای زیر با `ssh etebar-onprem`
> نوشته شده بودند؛ آن alias حذف/تغییر نام داد و دیگر resolve نمی‌شود. همه‌جای
> این سند به‌روز شد: `tavonigas-remote` (پیش‌فرض — از هر شبکه‌ای، از راه تونل
> وایرگارد) یا `tavonigas-local` (فقط داخل شبکهٔ خودِ تعاونی).
>
> ⚠️ **منقضی است برای `forge` — ۱۴۰۵/۰۷/۱۰ (2026-10-01).** این سند تا ۱۴۰۵/۰۶/۰۹ نوشته شده و طوری می‌خواند که انگار پروداکشن
> سالم و دیتادار است. در آن زمان **LXC تعاونی** واقعاً داده‌ای نداشت (راستی‌آزمایی ۱۴۰۵/۰۶/۲۶).
> اما `forge` (از ۱۴۰۵/۰۷/۰۵) حالا دادهٔ زندهٔ کالاپیکس دارد:
> **۴۱،۵۰۴ محصول، ۵۷،۱۵۸ رکورد تصویر** (اندازه‌گیری KPX-M7، ۱۴۰۵/۰۷/۱۰).
> Migration آخرین تا `20260918022246_add_source_domains` اعمال شد.
> --- 
> **تاریخی:** LXC تعاونی (**هنوز**) دیتادار نیست — همان شرح در
> [`DECISIONS_PENDING.md`](../DECISIONS_PENDING.md). اگر آن محیط rebuild شود، بدون migration نیاز دارد.
> این سند (مراحل، تله‌ها) از نظر فنی برای تعاونی درست است.

---

## 🔴 دو تصمیم امنیتی که در این دیپلوی گرفته شد

### ۱. داشبورد روی `127.0.0.1` بسته است، نه شبکهٔ محلی

> ⚠️ **این بند از ۱۴۰۵/۰۶/۱۳ بخشاً منسوخ است.** دلیل اصلی‌اش (نبود auth) برطرف
> شده — پایین را ببینید. خودِ bind هنوز `127.0.0.1` است چون بازکردنش یک تصمیم
> جداگانه است، نه یک پیامد خودکار.

**تا ۱۴۰۵/۰۶/۱۲ `apps/kalapix` هیچ احراز هویتی نداشت** — نه NextAuth، نه صفحهٔ
ورود، نه `app/api/auth`. این برخلاف `bazaar` بود که NextAuth کامل دارد و به همین
دلیل روی `0.0.0.0` منتشر شده.

باز کردن کالاپیکس روی شبکهٔ تعاونی یعنی هر کسی روی آن شبکه به یک پنل مدیریت بدون
رمز می‌رسد که خط لولهٔ تصاویر محصول و اتصال به فروشگاه ووکامرس را کنترل می‌کند.
پس عمداً فقط روی لوکال‌هاست سرور باز شد.

**دسترسی از لپ‌تاپ — منقضی است ۱۴۰۵/۰۷/۱۰ (2026-10-01):**

> اصل حالت: `kalapics.ir` از nginx تعاونی به `192.168.100.71:3000` (forge) پراکسی می‌شود. بدون تونل دسترسی حتی برای testing.
> تونل قدیم (برای تعاونی):
> ```bash
> ssh -L 3018:127.0.0.1:3018 tavonigas-remote  # منقضی
> ```

#### احراز هویت اضافه شد — ۱۴۰۵/۰۶/۱۳

`apps/kalapix` حالا NextAuth دارد (همان `@atlas/auth` مشترک با بقیهٔ اپ‌ها، ورود
با ایمیل/رمز عبور). `middleware.ts` آن **deny-by-default** است: هرچه در فهرست
عمومی (`/login`، `/api/auth/*`، `/api/health`) نباشد نیاز به session دارد —
شامل پروکسی `/api/kalapix/*` که بدون لاگین ۴۰۱ برمی‌گرداند، نه redirect.

`docker-compose.etebar-onprem.yml` از قبل `NEXTAUTH_URL`/`NEXTAUTH_SECRET` را پاس
می‌داد (بی‌استفاده بود). حالا واقعاً لازم‌اند:

```bash
# در فایل env سرور
KALAPIX_NEXTAUTH_URL=http://localhost:3018   # یا آدرس واقعی اگر پشت nginx رفت
NEXTAUTH_SECRET=<یک مقدار ۳۲ کاراکتری واقعی، نه پیش‌فرض dev>
```

بعد از هر دیپلوی روی دیتابیس خالی، یک‌بار کاربر ادمین بسازید. اسکریپتش
`services/kalapix-api/scripts/seed-admin.ts` است و ایمپتنت است (اجرای دوباره فقط
رمز/نام را به‌روز می‌کند).

⚠️ ایمیج پروداکشن `tsx` ندارد (devDependency است و `pnpm deploy --prod` حذفش
می‌کند)، پس `pnpm seed:admin` را **روی سرور در کانتینر prod نمی‌شود** اجرا کرد.
دو راه واقعی:

```bash
# راه ۱ (ترجیحی) — از چک‌اوت روی خود سرور، با اتصال به دیتابیس prod:
KALAPIX_DATABASE_URL="<همان مقدار env سرور>" \
KALAPIX_ADMIN_EMAIL="you@example.com" \
KALAPIX_ADMIN_PASSWORD="<حداقل ۱۲ کاراکتر>" \
  pnpm --filter @atlas/kalapix-api seed:admin

# راه ۲ — از لپ‌تاپ، روی تونل به پستگرس سرور:
ssh -L 5433:127.0.0.1:5432 tavonigas-remote
KALAPIX_DATABASE_URL="postgresql://<user>:<pass>@localhost:5433/kalapix_db" \
KALAPIX_ADMIN_EMAIL=... KALAPIX_ADMIN_PASSWORD=... \
  pnpm --filter @atlas/kalapix-api seed:admin
```

**❌ منتفی — `1405/06/26`:** «فقط `ports` را از `127.0.0.1:3018:3000` به
`3018:3000` تغییر دهید» **رد شد.** تصمیم جدید: پورت روی `127.0.0.1` قفل
می‌ماند برای همیشه، و کالاپیکس با بقیهٔ سرورهای این ماشین یکدست می‌شود — یک
vhost اختصاصی `kalapix.tavonigas.ir` پشت aaPanel nginx با Let's Encrypt،
دقیقاً همان الگوی `etebar.tavonigas.ir`:

```
کاربر → ArvanCloud edge → origin (سرور تعاونی) → aaPanel nginx + Let's Encrypt → 127.0.0.1:3018
```

⚠️ **نکتهٔ حیاتی:** رکورد DNS ی `*.tavonigas.ir` در **پنل ArvanCloud** تعریف
شده، نه ایرنیک/registrar. تغییر A-record مستقیم به IP سرور **بی‌اثر است** —
باید از پنل ArvanCloud مسیر عوض شود. مرجع کامل + چک‌لیست SSL→origin→Automatic:
[`docs/core/ops/ETEBAR_ONPREM.md`](../../core/ops/ETEBAR_ONPREM.md) (بخش
«DNS / CDN»). راه‌اندازی این vhost کار «سفر حضوری» است — چک‌لیست پایین‌تر.

تا آن موقع دسترسی همچنان فقط از راه تونل:
`ssh -L 3018:127.0.0.1:3018 tavonigas-remote`.

### ۲. `ENABLE_KALAPIX_WATCHERS=false` می‌ماند

روشن‌کردنش دو job تکرارشوندهٔ زندهٔ BullMQ را فعال می‌کند
(`image-fetch-watcher`, `wecobox-bulk-watcher`) که به سایت‌های شخص‌ثالث fetch می‌زنند
و روی فروشگاه واقعی `o2-market.ir` می‌نویسند — همان کلاس اکشنی که حادثهٔ فاز ۷ را
ساخت (شرح کامل در `ROADMAP.md`).

**این یک تصمیم جدا و صریح است، نه بخشی از دیپلوی روتین.** روشن‌کردنش:

```bash
ssh tavonigas-remote
cd /home/atlas/projects/atlas-platform
sed -i 's/^ENABLE_KALAPIX_WATCHERS=false/ENABLE_KALAPIX_WATCHERS=true/' .env.production
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --no-build kalapix-worker
```

---

## وضعیت سرور — بررسی‌شده در ۱۴۰۵/۰۶/۰۹ (منقضی برای تعاونی)

> ⚠️ **منقضی است — ۱۴۰۵/۰۷/۱۰ (2026-10-01).** این جدول **LXC تعاونی** را توصیف می‌کرد.
> کالاپیکس الان روی **`forge` (VM 210، `192.168.100.71`)** است:

| مورد | تعاونی (منقضی) | forge (KPX-M7، ۱۴۰۵/۰۷/۱۰) |
|---|---|---|
| دسترسی | `ssh tavonigas-remote` (کاربر `atlas`) | `ssh forge-remote` (کاربر `saeed`); `docker` needs `sudo` |
| IP شبکهٔ محلی | `192.168.100.70` | `192.168.100.71` |
| مسیر روی سرور | `/home/atlas/projects/atlas-platform` — گیت نیست | **`/data/src/atlas-platform`** — **گیت نیست**، rsync/scp |
| رجیستری محلی | `registry.aatilis.ir` (۵۰۲) | `localhost:5000` (خالی: `registry.aatilis.ir/atlas/...` تگ‌های محلی هستند، هرگز push نشده‌اند; `docker pull` آن‌ها شکست می‌خورد) |
| منابع | ۶ هسته، ۱۵ گیگ رم، ~۶۴ گیگ دیسک | `/` ۴۶G (۲۹G استفاده، ۱۸G آزاد، ۶۳٪)؛ `/data` ۱۴۷G (۲۵G استفاده، ۱۱۵G آزاد، ۱۸٪) — **docker root روی `/data`** |
| زنده از قبل | `atlas-etebar-prod`، `atlas-bazaar-prod`، `atlas-postgres-prod` | — (مستقل) |

**زیرساخت مشترک است:** کالاپیکس از همان `db`/`redis`/`minio` که برای etebar بالا
بودند استفاده می‌کند. هیچ سرویس جدید زیرساختی اضافه نمی‌شود و **هیچ سرویس موجودی
ری‌استارت نمی‌شود** — دیپلوی کاملاً افزایشی است.

**انجام‌شده در این نشست:**
- ✅ دیتابیس `kalapix_db` روی `atlas-postgres-prod` ساخته شد
- ✅ متغیرهای `KALAPIX_*` به `.env.production` اضافه شد (بک‌آپ:
  `.env.production.bak-before-kalapix-<تاریخ>`)
- ✅ سه بلاک سرویس به `docker-compose.etebar-onprem.yml` اضافه شد

---

## پورت‌ها

> ⚠️ **منقضی است — ۱۴۰۵/۰۷/۱۰ (2026-10-01).** اسکریپت و قسمت اول این سند **تعاونی** را توصیف می‌کردند.
> داده‌های زیر برای **`forge` (VM 210)** اندازه‌گیری شده‌اند:

| سرویس | پورت | انتشار |
|---|---|---|
| `kalapix` (داشبورد) | 3000 | `0.0.0.0:3000` — از nginx تعاونی به `kalapics.ir` پراکسی شده |
| `kalapix-api` | 4020 | **بدون host binding** — فقط از کانتینرهای شقیق روی شبکهٔ compose قابل دسترسی (نه از میزبان) |
| `kalapix-worker` | — | بدون پورت (worker پس‌زمینه) |

پورت‌های گرفته‌شدهٔ قبلی روی این سرور: `3007` (bazaar)، `3012` (etebar)، `9011` (کنسول minio).

---

## SSH به `forge` نیاز به MTU 1280 دارد — ۱۴۰۵/۰۷/۱۰ (2026-10-01)

اگر `ssh forge-remote` با «Connection timed out during banner exchange» یا KEXINIT timeout شکست می‌خورد و سرور
روی است (دیگری در آن‌جا SSH می‌کند)، مسئله **nested WireGuard tunnel** است (laptop → hub → pve1 → forge).
MTU پیش‌فرض `cloud-server` (۱۴۲۰) بعد از دو encapsulation بزرگ است:

```bash
sudo ip link set dev cloud-server mtu 1280
```

**مهم:** ICMP روی آن مسیر فیلتر شده (ping کار نمی‌کند حتی اگر SSH کار کند)؛ و fix **persistent نیست** — بعد از reboot یا `wg` restart دوباره بزن.
دیف کامل و تشخیص: `aatilis_ops/اسناد/فنی/تعاونی گاز/docs/01-infrastructure/دسترسی-و-تونل.md` (repo دیگر).

---

## اجرا

```bash
# روی لپ‌تاپ، در شبکهٔ تعاونی
./scripts/deploy/deploy-kalapix-onprem.sh            # build + انتقال + بالا آوردن + تأیید
./scripts/deploy/deploy-kalapix-onprem.sh --no-build # ایمیج‌های موجود محلی
```

### مراحلی که اسکریپت انجام می‌دهد

۱. build سه ایمیج (`atlas/kalapix:local`، `atlas/kalapix-api:local`، `atlas/kalapix-worker:local`)
۲. انتقال با `docker save | ssh | docker load` و **تأیید برابری ID** روی سرور
۳. گرفتن baseline از زمان شروع `atlas-etebar-prod` و `atlas-bazaar-prod`
۴. بک‌آپ و کپی `docker-compose.prod.yml` و `docker/`
۵. `up -d --no-build kalapix-api kalapix-worker kalapix` — **scope شده به همین سه سرویس**
۶. تأیید: جدول‌های `kalapix_db`، سلامت API، سلامت داشبورد، و این‌که etebar/bazaar
   ری‌استارت **نشده‌اند** (مقایسهٔ `StartedAt` با baseline)

> ⚠️ هرگز `--remove-orphans` نزن و `up` را بدون نام سرویس اجرا نکن — هر دو
> etebar و bazaar را می‌خوابانند.

---

## تلهٔ build: ایمیج پایهٔ Playwright

`docker/prod/Dockerfile.kalapix-worker` روی `mcr.microsoft.com/playwright:v1.49.0-noble`
سوار است. این آدرس از ایران با `connection refused` رد می‌شود و build را می‌شکند
(در همین نشست یک بار رخ داد). دو راه:

```bash
# ۱) اگر اینترنت پایدار شد، فقط ایمیج پایه را جدا بکش و بعد build کن
docker pull mcr.microsoft.com/playwright:v1.49.0-noble

# ۲) اگر ایمیج پایه از قبل محلی هست، build خودش از کش استفاده می‌کند
docker images | grep playwright
```

⚠️ تگ `v1.49.0` باید **دقیقاً** با نسخهٔ پکیج npm `playwright` در
`packages/core/scraper/package.json` یکی بماند — Playwright نسخهٔ کتابخانه را به
نسخهٔ مرورگرهای داخل ایمیج گره می‌زند.

---

## تلهٔ دیسک

build سه ایمیج (به‌خصوص ورکر با مرورگرها) کش build داکر را به‌شدت بزرگ می‌کند. در
همین نشست دیسک لپ‌تاپ ۱۰۰٪ پر شد و build شکست. پیش از شروع:

```bash
docker system df
docker builder prune -af   # فقط کش build — به ایمیج‌ها و volumeها دست نمی‌زند
```

⚠️ `docker system prune --volumes` نزن — volumeهای dev شامل دیتابیس‌های محلی‌اند.

---

## MinIO — نکتهٔ باز

پورت ۹۰۰۰ مینیو روی این سرور اصلاً به هاست publish نشده (فقط کنسولش روی
`127.0.0.1:9011`). یعنی URL عمومی تصاویر از مرورگر باز نمی‌شود.

**فعلاً مشکلی ایجاد نمی‌کند** چون فاز ۲ (انتقال تصاویر به MinIO) هنوز اجرا نشده و
باکت خالی است. ولی **پیش از اجرای فاز ۲ باید تصمیم گرفته شود** — گزینه‌ها در
[`NOTES.md`](../NOTES.md).

عمداً در این دیپلوی به سرویس `minio` دست زده نشد: اضافه‌کردن یک port mapping یعنی
recreate شدن آن کانتینر، و `etebar` از همان مینیو برای آپلود فایل استفاده می‌کند.

---

## تصاویر MinIO — بیرون مخزن — ۱۴۰۵/۰۷/۰۵

**کارت ۶ (۱۴۰۵/۰۷/۰۵) سه تغییر روی دو میزبان اعمال کرد که در هیچ مخزنی نیست.** اگر آن LXC یا آن VM بازنشسته و از backup بازتولید شود، این تغییرات
بی‌صدا برمی‌گردند و تصاویر با `minio:9000` نامحل دیگر باز نمی‌شوند — الگویِ تلهٔ ت۱۴
در playbook. **این بخش تنها جای مستندش است.**

| میزبان | فایل | تغییر |
|---|---|---|
| `forge` | `/data/kalapix/docker-compose.yml` | روی سرویس **`kalapix-api` فقط**: متغیرهای `MINIO_PUBLIC_*` (جزئیات پایین‌تر) |
| `forge` | همان فایل | روی سرویس `minio`: اضافه‌کردن `- "0.0.0.0:9000:9000"` به بخش `ports` |
| LXC 201 | `/etc/nginx/sites-available/kalapics.conf` | اضافه‌کردن `location /kalapix-images/` با پراکسی به VM |

بکاپ‌های پیش از تغییر (کنار خودِ فایل‌ها روی میزبان):
- `forge`: `docker-compose.yml.bak-20260927_200056-card6`
- `LXC 201`: `kalapics.conf.bak-20260927_200155-card6`

### ۱. متغیرهای `MINIO_PUBLIC_*` روی `kalapix-api`

سرویس `kalapix-api` روی `forge` باید بشناسد URL عمومی برای presigned توصیه‌کردن بیرون کانتینر کجاست. هویت‌داده‌های درونی (`MINIO_HOST=minio:9000`) به درون docker-compose محصور است؛ **بیرون**
(پیش از DNS سرور `192.168.100.70`):

```yaml
kalapix-api:
  environment:
    # — بقیه متغیرها —
    MINIO_PUBLIC_ENDPOINT: kalapics.ir
    MINIO_PUBLIC_PORT: 443
    MINIO_PUBLIC_USE_SSL: "true"
```

این دقیق اعدادی است که در `.env.production.example` (کامیت `02619fed`) با پیشوند
`KALAPIX_` ثبت شده‌اند — چون هر اپ مختص خودش دارد و `kalapix` آن را override می‌کند.
مقادیر دقیق محیط مختلف می‌شوند (مثلاً `localhost:3000` روی dev).

**چرا الزامی است:** SigV4 signature (AWS S3 compatible) امضای دارد که URI، method، و
**Host header** را شامل است. اگر سرور `Host` را بدون اصلاح forward کند (یعنی `minio`
درجای `kalapics.ir`)، سمت مینیو امضا را با `Host: minio` بررسی می‌کند و سمت کلاینت
(مرورگر) با `Host: kalapics.ir` انتظار دارد → **`SignatureDoesNotMatch`**.

### ۲. پورت ۹۰۰۰ منتشر شود روی تمام اینترفیس‌ها

```yaml
minio:
  ports:
    - "0.0.0.0:9000:9000"  # دقیقاً مورد نیاز، بدون این پراکسی ۵۰۲ می‌دهد
    - "127.0.0.1:9011:9001"  # کنسول (فقط محلی)
```

**چرا الزامی است:** nginx روی LXC 201 (`192.168.100.70`) به پورت `9000` روی VM (`192.168.100.71`)
وصل می‌شود برای presigned requests تصاویر. بدون این port publish، هیچ جواب نمی‌دهد.
منتشر شدن روی تمام اینترفیس‌ها (`0.0.0.0`) این را ریسکی می‌کند: هر IP روی LAN تعاونی می‌تواند S3 API مینیو را بزند — هرچند از اینترنت بسته است چون فقط پورت ۴۴۳ فوروارد می‌شود. دلایل محدودکردنش:

- روی همان LAN **کارتخوان POS** (۴ نقطه درخواست) و سیستم صندوق PAX نشسته‌اند.
- فقط **یک** مصرف‌کننده ی واقعیِ درخواست احراز‌نشده: nginx روی LXC تعاونی.

→ پورت خام `0.0.0.0:9000` ریسک است. **نگاه کنید به بخش ۴ پایین‌تر** برای محدودیت.

### ۳. Nginx proxy در LXC تعاونی

```nginx
location /kalapix-images/ {
    proxy_pass http://192.168.100.71:9000;
    proxy_set_header Host $host;
}
```

در `/etc/nginx/sites-available/kalapics.conf` روی LXC 201.

**دو نکتهٔ مهم در درستی این خط:**

a) **`proxy_pass` بدون URI دنباله** — اگر `http://192.168.100.71:9000/` نوشته شود
(با slash دنباله)، نام باکت که جزء path است حذف می‌شود. مثلاً درخواست
`GET /kalapix-images/product-123/image.jpg` روی proxy به
`GET /product-123/image.jpg` تبدیل می‌شود و MinIO آن را نمی‌شناسد.
**بدون slash دنباله: `/kalapix-images/…` به `…/kalapix-images/…` می‌رود.**

b) **`proxy_set_header Host $host;` الزامی است** — بدون این، آن Host
header ی کلاینت درون HTTP درخواست حفظ نمی‌شود و nginx pیش‌فرض `Host: minio`
(یا نام سرور اصلی) می‌فرستد. مینیو سپس **SigV4 signature را با Host ی اشتباه بررسی می‌کند** و
`SignatureDoesNotMatch` می‌دهد.

c) **URL‌های presigned فقط برای `GET` امضا شده‌اند** — اگر کلاینت `curl -I` (HEAD request)
بزند جواب `403 Forbidden` می‌دهد. **این خرابی نیست.** امضا method را شامل است؛ HEAD روی
presigned GET منع است. مرورگر خودکار با GET می‌رود؛ ابزار تست دستی (curl) باید `-X GET` را
روشن بفهمد یا فقط `curl` کافی است (پیش‌فرض GET).

### ۴. محدودیت پورت ۹۰۰۰ روی LAN تعاونی — `iptables` و `docker-user-minio-restrict.service`

پورت ۹۰۰۰ **الزام است** برای nginx تا بتواند بپذیرد. **منتشر شدن روی تمام اینترفیس‌ها
(۰.۰.۰.۰) اما ریسک است** — کل S3 API MinIO روی LAN باز می‌شود و هر دستگاه می‌تواند
درخواست بدون احراز بفرستد.

**محدودیت:** یک قاعدهٔ `iptables` در زنجیرهٔ `DOCKER-USER` (جایی که docker پورت‌های
publish‌شده را فیلتر می‌کند):

```
-A DOCKER-USER -s 192.168.100.70/32 -p tcp --dport 9000 -j RETURN
-A DOCKER-USER -p tcp --dport 9000 -j DROP
```

یعنی: فقط `192.168.100.70` (nginx LXC) پورت ۹۰۰۰ را باز می‌کند؛ بقیه drop می‌شوند.
اگر کسی این iptables قاعده را برداشت:
- **S3 API مینیو روی پورت ۹۰۰۰ برای کل LAN باز می‌شود** — هم کارتخوان POS و هم صندوق دارای
  دسترسی بدون رمز.
- اگر قاعده drop شود و کنترل‌کننده دستگاه خود را restore کند، ریسک **سکوت می‌ماند** — هیچ
  log یا alarm نیست. کالاپیکس شاید هنوز کار کند ولی پورت دیگر «محلی» نیست.

**پایداری:** قاعده در `/usr/local/sbin/docker-user-minio-restrict.sh` (اسکریپت
idempotent که `iptables -C` پیش از `iptables -A` بزند) و سپس **سرویس systemd**
`docker-user-minio-restrict.service` از نوع `oneshot` و `enabled`:

```ini
[Unit]
After=docker.service
Requires=docker.service

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/docker-user-minio-restrict.sh
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
```

**مهم:** بدون `docker-user-minio-restrict.service` enabled روی `forge`، اولین ری‌بوت
قاعده drop می‌کند و این کار مخفی‌انه گم می‌شود. اگر درخواست‌ها شروع شود fail شدن یا
timeout دادن، دلیل واضح نمی‌شود مگر اینکه `iptables -S DOCKER-USER` را بپرسی.

---

## بکاپ شبانهٔ منطقی — ۱۴۰۵/۰۷/۰۶

**اسکریپت `/www/backup/scripts/backup-daily.sh` روی LXC تعاونی زندگی می‌کند و در مخزن
نیست** (مستند شده در بخش پایین‌تر؛ دیف کامل آن‌جا). ولی دو cron روی دو میزبان وجود دارند که
باید پیش از first rebuild شناخته شوند:

| میزبان | کران | دیتابیس‌ها | مقصد |
|---|---|---|---|
| **LXC 201** | `atlas` user، ساعت **۰۱:۰۰** | `etebar_db`، `bazaar_db` | `/opt/atlas-stack/backup/dumps` |
| **VM `forge`** | `root`، ساعت **۰۲:۳۰** | `kalapix_db` (postgres داخل `/data`) | `/data/kalapix/backup/dumps` |

**۱. زمان‌بندی عمداً **پیش** از `vzdump` ی پایهٔ میزبان است:**
- LXC 201: cron ۰۱:۰۰ → vzdump ۰۲:۳۰ (پنجاه و نه دقیقه فاصله)
- `forge` (روی pve1): cron ۰۲:۳۰ → vzdump ۰۳:۳۰ (هفتاد دقیقه فاصله)

چرا مهم است: `vzdump` یک backup سطح‌ماشین **crash-consistent** است — snapshot گرفتن و tar کردن خود VM. `pg_dump -Fc` یک backup **منطقی** دیتابیس است. این دو متمم هم‌اند: اگر dump منطقی **بعد از** `vzdump` انجام شود، هیچ نسخهٔ logical روی backup محفوظ نمی‌رود (فایل dump فقط درون VM ماند). ترتیب درست: dump منطقی ۰۱/۰۲ → خودِ فایل روی دیسک میزبان → `vzdump` هر شب آن فایل را **off-host** (بیرون VM) برمی‌برد.

**۲. `DUMP_DIR` روی `forge` عمداً `/data` است، نه `/`:**
VM `forge` (اندازه‌گیری KPX-M7، ۱۴۰۵/۰۷/۱۰ / 2026-10-01):
- `/` ۴۶G (۲۹G استفاده، ۱۸G آزاد، ۶۳٪)
- `/data` ۱۴۷G (۲۵G استفاده، ۱۱۵G آزاد، ۱۸٪)

`/data` است مقصد چون (۱) **دیسک جداست** (`tank/shakhsi` روی Proxmox)، پس یک root filesystem پُر شده نمی‌تواند backup‌ها را با خود بکشد؛ (۲) این راهی است که `vzdump` هر شب آن را **off-host** برمی‌برد؛ (۳) far more headroom دارد (۱۱۵G vs ۱۸G)، بنابراین retention می‌تواند رشد کند بدون تهدید root filesystem.

**۳. متغیرهای اسکریپت:**
اسکریپت `/www/backup/scripts/backup-postgres.sh` در مخزن (کامیت `42b2d7cd`) پارامتری است:
- `CONTAINER`: اسم docker
- `PGUSER`: کاربر postgres
- `DATABASES`: لیست دیتابیس‌ها
- `DUMP_DIR`: مقصد
- `KEEP_DAYS`: retention روز (۱۴ روز)
- `MIN_FREE_MB`: اگر فضا کمتر آن بود، اسکریپت بدون dump هشدار می‌دهد و خارج می‌شود

دو cron بالا این اسکریپت را با پارامتر مختلف صدا می‌زنند:
- LXC 201: `docker-compose.etebar-onprem.yml` ← `atlas-postgres-prod` و دو دیتابیس
- `forge`: postgres خودِ VM، کاربر `kalapix` (PostgreSQL کنار توی `/data/kalapix` مستقل)

**این بخش فقط سرنام است — دیف و تأیید کامل اسکریپت بخش «بکاپ شبانه» بالاتر می‌آید.**

---

## تأیید دستی پس از دیپلوی

```bash
# جدول‌های kalapix_db
ssh tavonigas-remote 'docker exec atlas-postgres-prod psql -U atlas -d kalapix_db -c "\dt"'

# سلامت API از خود سرور
ssh tavonigas-remote 'curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:4020/health'

# داشبورد از راه تونل
ssh -L 3018:127.0.0.1:3018 tavonigas-remote
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3018/api/health

# ورکر بالا و بدون کرش
ssh tavonigas-remote 'docker logs atlas-kalapix-worker-prod --tail 30'

# etebar و bazaar دست‌نخورده
ssh tavonigas-remote 'docker ps --format "{{.Names}}\t{{.Status}}" | grep -E "etebar|bazaar"'
```

---

## وضعیت واقعی — راستی‌آزمایی ۱۴۰۵/۰۶/۲۶

> 🚨 **پروداکشن کالاپیکس خالی است.** کانتینرها بالا و healthy‌اند، ولی هیچ
> دیتایی سرو نمی‌شود و کد auth روی سرور نیست. راستی‌آزمایی مستقیم (فقط
> خواندنی، روی `tavonigas-remote`) در ۱۴۰۵/۰۶/۲۶:

| سنجه | مقدار واقعی |
|---|---|
| کانتینرها | `atlas-kalapix-prod`, `atlas-kalapix-api-prod`, `atlas-kalapix-worker-prod` — هر سه `Up 9 days` |
| ایمیج | `atlas/kalapix:local` — build شده **۱۴۰۵/۰۶/۰۹ (2026-08-31)**، بیات |
| `kalapix_db` | **۹ مگابایت** — `products`=۰ · `store_products`=۰ · `sites`=۰ · `images`=۰ · `matches`=۰ · `sync_statuses`=۰ |
| migrationها | فقط ۴ تا، آخری `20260830222025_add_undo_log` |
| جدول `users` | **وجود ندارد** — migration `20260903230730_add_user_auth` هرگز اعمال نشده |
| باکت MinIO `kalapix-images` | **وجود ندارد** (فقط `aip-assets`, `invoices`, `personnel`) |
| دیسک سرور | ۸۹G کل، ۴۱G آزاد |

**یعنی:**

1. دیپلوی ۱۴۰۵/۰۶/۰۹ (بخش‌های بالا) فقط **کد** بود؛ مهاجرت داده هیچ‌وقت جزو
   دامنه‌اش نبود و انجام نشد.
2. کار auth ی ۱۴۰۵/۰۶/۱۳ (بالا، «احراز هویت اضافه شد») **روی پروداکشن نیست** —
   ایمیج مال ۰۸/۳۱ است و جدول `users` وجود ندارد. هر تلاش ورود همان خطای
   گمراه‌کننده را می‌دهد («رمز اشتباه»، چون `db.user` تعریف‌نشده است).
3. «پروداکشن روی سرور تعاونی بالاست» فقط دربارهٔ **بالا بودن کانتینرها** درست
   است، نه دربارهٔ سرو کردن دیتا.
4. تنها نسخهٔ زندهٔ دادهٔ کالاپیکس، دیتابیس **dev روی لپ‌تاپ** است (۵۶٬۸۱۶
   `images`، باکت MinIO ۲۲G) — به‌علاوهٔ بایگانی خارجی.

شرح کامل تصمیم‌ها و یافته‌ها: [`DECISIONS_PENDING.md`](../DECISIONS_PENDING.md).

**تصمیم:** کالاپیکس فعلاً روی **dev** کار می‌کند (نه پروداکشن). رساندن پروداکشن
به کد فعلی + مهاجرت دیتا به «سفر حضوری» موکول شده — چک‌لیست پایین‌تر.

---

## چک‌لیست سفر حضوری — رساندن پروداکشن به وضعیت واقعی

> **چرا موکول شد:** مهاجرت ۲۲ گیگ دادهٔ dev از راه تونل وایرگارد عملی نیست —
> LAN تعاونی حدود ۶ مگابایت بر ثانیه است (یعنی چیزی حدود یک ساعت، به‌شرط
> پایداری کامل تونل). وقتی سعید **حضوری** در تعاونی است (روی همان LAN، بدون
> افت تونل)، این چک‌لیست را به همین ترتیب اجرا کن:

1. **build و انتقال ایمیج‌های جدید.** رجیستری `registry.aatilis.ir` در دسترس
   نیست، پس مثل قبل ایمیج‌ها روی خودِ سرور build می‌شوند (نه `docker save |
   ssh | docker load` از لپ‌تاپ) — همان روش
   [`docs/core/ops/ONPREM_REMOTE_BUILD.md`](../../core/ops/ONPREM_REMOTE_BUILD.md)
   که برای bazaar/etebar جا افتاده. برای `kalapix-worker` (ایمیج پایهٔ
   Playwright از `mcr.microsoft.com`) این روش کار نمی‌کند — سرور به آن
   دسترسی ندارد؛ همان build-روی-لپ‌تاپ + `docker save | ssh | docker load` را
   با `scripts/deploy/deploy-kalapix-onprem.sh` بزن (الان `SSH_HOST` درستش
   شده).
2. **`prisma migrate deploy`** تا اسکیما به `20260903230730_add_user_auth`
   برسد (و هر migration بعدی که تا آن روز اضافه شده). بدون این، جدول `users`
   وجود ندارد و auth کار نمی‌کند.
3. **ساخت باکت MinIO `kalapix-images`** — الان اصلاً وجود ندارد.
4. **مهاجرت دادهٔ ۲۲ گیگ از dev.** دیسک سرور فقط **۴۱G آزاد** دارد، پس انتقال
   مستقیم کل باکت MinIO دِو (۲۲G) ریسکی است — قبل از هر انتقالی `df -h /`
   دوباره چک شود. گزینه‌های انتقال (روی خودِ LAN تعاونی، نه تونل):
   - `rsync`/`mc mirror` مستقیم بین MinIO دِو و MinIO سرور، اگر لپ‌تاپ و سرور
     واقعاً روی یک LAN باشند (سریع‌ترین، ولی روی همان دیسک ۴۱G مقصد می‌نشیند)
   - انتقال با هارد اکسترنال (همان دستگاهی که برای بایگانی ۴۳ گیگ استفاده شد؛
     `docs/kalapix/DECISIONS_PENDING.md` بخش ۱) — دور می‌زند تونل و دیسک لپ‌تاپ
     را درگیر نمی‌کند، ولی قدم دستی اضافه دارد
   - پیش از انتقال دیتابیس (`kalapix.db` / پستگرس dev) هم منتقل شود، نه فقط
     تصاویر — وگرنه رکوردها به فایل‌های MinIO اشاره می‌کنند که هنوز نرسیده‌اند
5. **`seed-admin.ts` با رمز قوی.** اسکریپت
   (`services/kalapix-api/scripts/seed-admin.ts`) رمز کمتر از ۱۲ کاراکتر را
   **رد می‌کند**، نه فقط هشدار — طبق روش «راه ۱» در بالا (از چک‌اوت خودِ سرور،
   چون `tsx` در ایمیج پروداکشن نیست).
6. **`ENABLE_KALAPIX_WATCHERS` دست‌نخورده `false` بماند.** روشن‌کردنش دو job
   زندهٔ BullMQ را فعال می‌کند که به سایت‌های شخص‌ثالث fetch می‌زنند و روی
   `o2-market.ir` واقعی می‌نویسند — تصمیم جداست، بخش «۲» بالا.

⚠️ همهٔ مراحل بالا **روی پروداکشن واقعی می‌نویسند.** هیچ‌کدام را بدون حضور و
تأیید صریح سعید در همان لحظه اجرا نکن.

---

## بکاپ شبانه — ۱۴۰۵/۰۷/۰۲ (2026-09-24)

**اسکریپت `/www/backup/scripts/backup-daily.sh` روی خودِ سرور تعاونی زندگی
می‌کند و در هیچ مخزنی نیست.** کران واقعی سرور:

```
30 3 * * * /usr/bin/flock -n /tmp/atlas-backup.lock /www/backup/scripts/backup-daily.sh
```

این بخش تنها ردی است که این تغییر در مخزن می‌گذارد — **دیف را عیناً همین‌جا نگه
دار**، چون با هر بازنصب سرور خودِ فایل از بین می‌رود.

### مسئله

اسکریپت قبلی هر شب کل والیوم MinIO پروداکشن را بدون استثنا `tar -czf` می‌کرد و
فقط `etebar_db` (+ `globals`) را dump می‌کرد. تا وقتی باکت `kalapix-images`
(کارت ۸ روادمپ، ~۲۴G JPEG) خالی بود بی‌ضرر بود. بعد از پر شدن آن باکت:

- JPEG با gzip فشرده نمی‌شود → هر تاربال ≈۲۲G؛ با `RETENTION_DAYS=14` یعنی
  بیش از ۳۰۰G روی دیسکی با ~۵۸G آزاد — **شب سوم `/` پر می‌شود** و `etebar`
  (فروشگاه زنده)، `bazaar` و `kalapix` هر سه با هم می‌خوابند.
- اسکریپت `set -euo pipefail` داشت؛ `tar` که با «no space left» شکست می‌خورد
  اجرا را **قبل از** خط پاک‌سازی retention قطع می‌کرد — یعنی خودش را هم تمیز
  نمی‌کرد.
- `kalapix_db` (بعد از کارت ۷: ۴۱۵۰۴ محصول، ۵۷۱۵۸ رکورد تصویر) در هیچ بکاپی
  نبود.

### تغییر اعمال‌شده روی سرور

پیش از هر ویرایشی نسخهٔ پشتیبان گرفته شد: `sudo cp
/www/backup/scripts/backup-daily.sh{,.bak-1405-07-02}` (کنار خودِ اسکریپت روی
سرور مانده، برای rollback).

دیف نهایی (اعمال‌شده روی سرور در ۱۴۰۵/۰۷/۰۲):

```diff
 #!/usr/bin/env bash
-set -euo pipefail
+# NOTE: no `-e`. A single failed step (e.g. one pg_dump) must not silently
+# skip the steps after it — most importantly the retention `find -delete`
+# calls. That silent-skip was the exact failure mode card #13 found: a
+# broken `tar` (no space left) used to abort the script before retention
+# cleanup ran, so the script never cleaned up after itself. Each step below
+# checks its own exit status explicitly and folds it into $FAILED; every
+# step still runs, and the script exits non-zero at the end iff something
+# failed, so cron/logs still surface the problem.
+set -uo pipefail
 
 DB_BACKUP_DIR=/www/backup/atlas/db
 MINIO_BACKUP_DIR=/www/backup/atlas/minio
 MINIO_SRC=/var/lib/docker/volumes/atlas-prod_minio_prod_data/_data
 RETENTION_DAYS=14
 DATE=$(date +%Y%m%d_%H%M%S)
+FAILED=0
 
 mkdir -p "$DB_BACKUP_DIR" "$MINIO_BACKUP_DIR"
 
 echo "[$(date '+%F %T')] == db backup start =="
-docker exec atlas-postgres-prod pg_dump -U atlas -Fc etebar_db > "$DB_BACKUP_DIR/etebar_db_${DATE}.dump"
-echo "[$(date '+%F %T')] dumped etebar_db"
-docker exec atlas-postgres-prod pg_dumpall -U atlas --globals-only > "$DB_BACKUP_DIR/globals_${DATE}.sql"
+
+if docker exec atlas-postgres-prod pg_dump -U atlas -Fc etebar_db > "$DB_BACKUP_DIR/etebar_db_${DATE}.dump"; then
+  echo "[$(date '+%F %T')] dumped etebar_db"
+else
+  echo "[$(date '+%F %T')] ERROR: etebar_db dump failed" >&2
+  FAILED=1
+fi
+
+if docker exec atlas-postgres-prod pg_dump -U atlas -Fc kalapix_db > "$DB_BACKUP_DIR/kalapix_db_${DATE}.dump"; then
+  echo "[$(date '+%F %T')] dumped kalapix_db"
+else
+  echo "[$(date '+%F %T')] ERROR: kalapix_db dump failed" >&2
+  FAILED=1
+fi
+
+if docker exec atlas-postgres-prod pg_dumpall -U atlas --globals-only > "$DB_BACKUP_DIR/globals_${DATE}.sql"; then
+  echo "[$(date '+%F %T')] dumped globals"
+else
+  echo "[$(date '+%F %T')] ERROR: globals dump failed" >&2
+  FAILED=1
+fi
+
 find "$DB_BACKUP_DIR" -type f -mtime "+${RETENTION_DAYS}" -delete
 
 echo "[$(date '+%F %T')] == minio backup start =="
-tar -czf "$MINIO_BACKUP_DIR/minio_${DATE}.tar.gz" -C "$MINIO_SRC" .
+
+# kalapix-images (~24G of JPEG) is deliberately excluded: gzip does not shrink
+# JPEG, so a full tar of it is ~22G per night and 14 nightly copies would fill
+# the disk (see docs/kalapix/deployment/ONPREM.md, "بکاپ شبانه"). Verified
+# copies of that data already exist on the dev MinIO and the external-drive
+# archive. `--exclude=./kalapix-images` (leading `./`) matches how `tar -C
+# "$MINIO_SRC" .` names paths; without the `./` the pattern silently matches
+# nothing.
+if tar -czf "$MINIO_BACKUP_DIR/minio_${DATE}.tar.gz" --exclude=./kalapix-images -C "$MINIO_SRC" .; then
+  echo "[$(date '+%F %T')] tarred minio (excl. kalapix-images)"
+else
+  echo "[$(date '+%F %T')] ERROR: minio tar failed" >&2
+  FAILED=1
+fi
+
 find "$MINIO_BACKUP_DIR" -type f -mtime "+${RETENTION_DAYS}" -delete
 
-echo "[$(date '+%F %T')] == done =="
+if [ "$FAILED" -eq 0 ]; then
+  echo "[$(date '+%F %T')] == done =="
+else
+  echo "[$(date '+%F %T')] == done with errors — see above ==" >&2
+fi
+exit "$FAILED"
```

توضیح دو نکتهٔ سخت‌گیرانه‌ای که کارت روی آن‌ها تأکید کرده بود:

- **`--exclude` باید `./kalapix-images` باشد، نه `kalapix-images`** — چون
  `tar -C "$MINIO_SRC" .` مسیرها را با `./` می‌سازد؛ بدون `./` الگو بی‌صدا
  هیچ‌چیز را مستثنا نمی‌کرد.
- **حذفِ `set -e`** — تا یک dump شکست‌خورده (مثلاً قفل جدول) بی‌صدا خط
  پاک‌سازی retention را نگیرد. اسکریپت الان با کد خروج غیرصفر خارج می‌شود اگر
  چیزی شکست بخورد (برای دیده‌شدن در لاگ/cron)، ولی همهٔ مراحل — از جمله هر دو
  خط `find -delete` — همیشه اجرا می‌شوند.

### تست پذیرش — اجرای دستی واقعی روی سرور، ۱۴۰۵/۰۷/۰۲

```
$ sudo /www/backup/scripts/backup-daily.sh
[2026-09-24 11:28:21] == db backup start ==
[2026-09-24 11:28:21] dumped etebar_db
[2026-09-24 11:28:23] dumped kalapix_db
[2026-09-24 11:28:23] dumped globals
[2026-09-24 11:28:23] == minio backup start ==
[2026-09-24 11:28:23] tarred minio (excl. kalapix-images)
[2026-09-24 11:28:23] == done ==
$ echo $?
0
```

نتیجه (باکت `kalapix-images` هنوز خالی است — کارت ۸ اجرا نشده، پس شرط پذیرشِ
سبک‌تر «قبل از کارت ۸» به کار رفت):

- `minio_20260924_112821.tar.gz` — ۶٬۲۱۹٬۱۰۴ بایت (`tar tzf` صفر ورودی با
  پیشوند `./kalapix-images` — همان‌طور که انتظار می‌رفت چون باکت خالی است)
- `kalapix_db_20260924_112821.dump` — ۱۰٬۹۶۳٬۵۰۴ بایت؛ `pg_restore --list`
  رویش تست شد: `TOC Entries: 194`، `dbname: kalapix_db`، خواندنی ✅
- `df -h /` قبل و بعد یکسان: `52G` استفاده‌شده از `114G` (بدون تغییر محسوس)

فایل‌های همین اجرای دستی (سه فایل بالا) بعد از تست پاک شدند؛ فایل‌های واقعی
کران (`*_033001.*`) دست‌نخورده ماندند.

### دو چیز دیگر که دیده شد ولی عمداً در همین کارت اصلاح نشد

- `/www/backup` روی **همان** پارتیشن `/` است (`df /www` همان LV را نشان
  می‌دهد) — این «بکاپ» فقط در برابر خطای انسانی محافظت می‌کند، نه خرابی دیسک.
- `bazaar_db` و `aip_db` هم روی همین سرور زنده‌اند و در این اسکریپت dump
  نمی‌شوند. قضاوت دربارهٔ افزودنشان مال کالاپیکس نیست — فقط ثبت می‌شود.

### rollback

```bash
ssh tavonigas-local 'sudo cp /www/backup/scripts/backup-daily.sh.bak-1405-07-02 \
  /www/backup/scripts/backup-daily.sh'
```

---

## کارهای باقی‌مانده (خارج از این دیپلوی)

طبق `ROADMAP.md` فاز ۸، این‌ها هنوز باز و **عمداً موکول‌شده‌اند**:

- معیار پذیرش رسمی فاز ۸: یک چرخهٔ کامل `fetch → approve → sync` روی پروداکشن
  — غیرممکن تا «چک‌لیست سفر حضوری» بالا اجرا شود (پروداکشن دیتا ندارد)
- روشن‌کردن `ENABLE_KALAPIX_WATCHERS` (تصمیم جدا — بالا)
- ~~بازنشستگی دو سرویس systemd~~ ✅ در ۱۴۰۵/۰۶/۱۳ هر دو `stop` + `disable` شدند
- ~~آرشیو مخزن پایتون~~ ✅ منتقل شد به `~/projects/بایگانی/kalapix`
- ~~افزودن احراز هویت به داشبورد~~ ✅ کد آماده است؛ **ولی روی پروداکشن دیپلوی
  نشده** (بالا را ببین) — migration نرفته یعنی جدول `users` روی سرور نیست
- ~~باز کردن پورت ۳۰۱۸ روی شبکه~~ ❌ **منتفی، ۱۴۰۵/۰۶/۲۶** — پورت `127.0.0.1`
  می‌ماند؛ به‌جایش vhost ی nginx (بالا را ببین)
- ~~رفع `SSH_HOST` خراب در `deploy-kalapix-onprem.sh`~~ ✅ در همین نشست رفع شد
