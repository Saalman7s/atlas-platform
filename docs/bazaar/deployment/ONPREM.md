# دیپلوی bazaar روی سرور on-premise تعاونی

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

> ### این سند: کدام نسخهٔ bazaar؟
>
> از ۱۴۰۵/۰۷/۰۵ **دو نمونهٔ مستقل bazaar** وجود دارد:
>
> | نمونه | جا | دیتابیس | آدرس | مالک |
> |---|---|---|---|---|
> | **تعاونی** (موضوع همین سند) | LXC 201 | `bazaar_db` | `http://192.168.100.70:3007` | تعاونی |
> | **«آیه»** (شخصی) | VM 210 `forge` | **`ayeh_db`** | `ayeh.aaween.ir` · `ayeh.aatilis.ir` | سعید |
>
> نسخهٔ تعاونی **از `0.0.0.0` برداشته شد** و به `127.0.0.1:3007` محدود شد؛ nginx روی
> همان `192.168.100.70:3007` جلویش نشست تا آدرس برای پرسنل عوض نشود (NextAuth به
> `BAZAAR_NEXTAUTH_URL` حساس است) ولی از اینترنت بسته شود. تأیید: از LAN `307`،
> از اینترنت `000`.
>
> **نمونهٔ «آیه»** با مستأجر `aaween` (آوین) از دیتابیس dev منتقل شد — ۶۲ محصول،
> ۸ فاکتور، ۲ کاربر. دیتابیسش به نام **آیه** است نه آوین. مسیرش روی VM:
> `/data/bazaar-ayeh/` (روی `tank/shakhsi`، نه SSD).
>
> ✅ **دادهٔ «آیه»/آوین دادهٔ تست است — روی آن بنویسید.** تصمیم سعید ۱۴۰۵/۰۷/۰۷:
> agent ها می‌توانند تست‌هایشان را روی این نمونه اجرا کنند و **لازم نیست احتیاط
> به خرج بدهند**. این بند به این دلیل نوشته شده که هیچ منعی برای آن وجود نداشت و
> agent ها از روی محافظه‌کاری خودشان یکی می‌ساختند — «شخصی» در جدول بالا یعنی مالکش
> سعید است، نه اینکه دست‌نزدنی است. نمونهٔ **تعاونی** (`bazaar_db`، LXC 201) داده
> واقعی مشتری دارد و این اجازه شامل آن **نمی‌شود**.
>
> **bazaar مسیریابی per-domain ندارد** — مستأجر با `slug` انتخاب می‌شود، پس هر دو
> دامنه به یک نمونه می‌رسند. تفکیک per-tenant کار بعدی است.
>
> دو ناسازگاری در `docker-compose.bazaar-standalone.yml` که برای «آیه» با override
> دور زده شد و **در خود فایل اصلاح نشده**: mount را `/var/lib/postgresql/data`
> گذاشته (PG18 محل داده را عوض کرده، باید `/var/lib/postgresql` باشد وگرنه بالا
> نمی‌آید)، و `postgres:16-alpine` پین می‌کند درحالی‌که dev روی ۱۸ است.

> ---
> ## ✅ ۱۴۰۵/۰۷/۰۹ (2026-10-01) — **`ayeh.aaween.ir` زنده و تأییدشده است**
>
> نشست `BZR-M12`. همهٔ سطرهای زیر در این تاریخ **اندازه‌گیری شدند**، نقل نشده‌اند.
>
> | مورد | وضعیت سنجیده‌شده |
> |---|---|
> | `bazaar-app` روی `forge` | `0.0.0.0:3007→3000`، بالا، `127.0.0.1:3007/api/health` → **۲۰۰** |
> | `ayeh_db` | **۴۳ جدول**؛ سه مستأجر: `aaween`/آوین، `aatilis`/آتیلیس، `sample-stationery` |
> | vhost `ayeh.conf` روی LXC 201 | **از قبل کامل** — `listen 80`+`443 ssl`، `server_name ayeh.aaween.ir ayeh.aatilis.ir`، `proxy_pass` به `192.168.100.71:3007` |
> | allowlist آن vhost | `include /etc/nginx/arvan-allow.conf` — **و `internal-allow.conf` نیست** |
> | مسیر LXC 201 → `192.168.100.71:3007` | **۲۰۰** |
> | `NEXTAUTH_URL` | **از قبل `https://ayeh.aaween.ir`** — هم در `.env` استک و هم در env کانتینر در حال اجرا |
> | `ayeh.aaween.ir` | ✅ **زنده** — رکورد CDN را سعید همان روز زد |
> | `ayeh.aatilis.ir` | ❌ همچنان رکورد ندارد — **عمداً**، حوزهٔ این کار نبود |
>
> **رکوردی که زده شد** (zone `aaween.ir` روی ArvanCloud؛ `NS` هر دو دامنه `*.ns.arvancdn.ir` است):
> نوع `A` · نام `ayeh` · مقدار **`188.210.79.208`** · ابری/CDN **روشن** · SSL **non-strict**.
> همین الگو برای `ayeh.aatilis.ir` هم کار می‌کند، هر وقت لازم شد.
>
> `188.210.79.208` حدس نیست: به ترافیک غیرآروان **۴۰۳** می‌دهد (همان رفتار allowlist) و
> گواهی self-signed مستندِ مبدأ را ارائه می‌کند. ⚠️ IP **خروجی** سرور
> (`31.171.101.193`) چیز دیگری است و روی ۴۴۳/۸۰ **هیچ جوابی نمی‌دهد** — آن را در پنل وارد نکنید.
>
> ### تست پذیرش — اجرا شد، نه فرض
>
> بعد از زدن رکورد، از لپ‌تاپ روی اینترنت عمومی:
>
> | # | چیزی که سنجیده شد | نتیجه |
> |---|---|---|
> | ۱ | `dig +short ayeh.aaween.ir` | `185.143.234.131` · `185.143.233.131` (لبهٔ آروان) |
> | ۲ | `https://ayeh.aaween.ir/` | **۳۰۷** → `location: /login` |
> | ۳ | گواهی عمومی | `CN=aaween.ir`، صادرکننده **Let's Encrypt**، تا ۱۶ نوامبر ۲۰۲۶، `ssl_verify_result=0` |
> | ۴ | `/login` | **۲۰۰** |
> | ۵ | ورود NextAuth با `saeed@aaween.local` | **۳۰۲** با `location: https://ayeh.aaween.ir` — یعنی `NEXTAUTH_URL` از راه CDN هم درست است |
> | ۶ | `/api/auth/session` با آن کوکی | نشست واقعی: نقش `SUPER_ADMIN`، `organizationId=f9cd248a…` (آوین)، `lastLoginAt` همان لحظه |
> | ۷ | `/pos` با آن کوکی | **۲۰۰** |
> | ۸ | `kalapics.ir` و `etebar.tavonigas.ir` بعد از تغییر | ۳۰۷ و ۲۰۰ — دست‌نخورده |
>
> **و یک عدد موروثی دیگر که غلط بود:** بند بالای همین سند می‌گوید «آیه» با **۲ کاربر**
> از dev منتقل شد. `ayeh_db` در واقع **هر ۶ کاربر فیکسچر dev** را دارد
> (`saeed@aaween.local`، `faezeh@aaween.local`، `admin@sample.local`،
> `admin@bazaar.aatilis.ir`، `admin-atilis@dev.local`، `op-test@bazaar.local`).
>
> 🔴 **نتیجهٔ امنیتی که از همین درمی‌آید:** این نمونه الان **از اینترنت عمومی** در دسترس
> است و رمز هر شش حساب همان رمز مستندِ `docs/bazaar/DEV_LOGINS.md` است — که عمداً در
> مخزن نوشته شده چون قرار بود فقط `localhost` باشد. دادهٔ آیه تست است و این یک رخنهٔ
> فوری نیست، ولی **یک نمونهٔ عمومی با رمزهای منتشرشده** است. اگر این دامنه ماندنی است،
> رمزها باید عوض شوند یا حساب‌های dev حذف شوند. تصمیمش مال سعید است.
>
> ### 🔴 گواهی TLS بلوکر **نیست** — این اشتباه یک بار اتفاق افتاد
>
> `ayeh.conf` از `/etc/nginx/certs/origin.crt` استفاده می‌کند که SAN هایش فقط
> `etebar.tavonigas.ir`، `panel.tavonigas.ir`، `tavonigas.ir`، `*.tavonigas.ir` و
> `IP:192.168.100.70` است — **هیچ SAN ای برای `aaween.ir` ندارد.** یک `impl-scout`
> از همین واقعیت درست نتیجه گرفت که «گواهی باید بازساخته شود» و **غلط بود.**
>
> ردش ساده است: **`kalapics.conf` عیناً همان فایل گواهی را استفاده می‌کند**، و آن SAN هم
> `kalapics.ir` را **ندارد** — درحالی‌که `https://kalapics.ir` از اینترنت عمومی کار
> می‌کند (۳۰۷، با گواهی معتبر Let's Encrypt روی لبهٔ آروان). یعنی آروان در حالت
> **non-strict** است و گواهی مبدأ را **اعتبارسنجی نمی‌کند**، پس SAN بی‌ربط است.
>
> → **قاعده: قبل از ساختن گواهی برای مبدأ، اول ببین یک دامنهٔ در حال کار روی همین
> مبدأ چه گواهی‌ای دارد.** اگر آن هم SAN ندارد، SAN مسئله نیست.
> (تنها حالتی که مهم می‌شود: روزی که آروان strict شود — بدهی آیندهٔ ثبت‌شده، نه بلوکر امروز.)
>
> ### ⚠️ تلهٔ MTU — دسترسی SSH به سرور
>
> `ssh forge-remote` / `tavonigas-remote` با «Connection reset» یا هنگ بعد از KEXINIT
> شکست می‌خورد تا وقتی MTU تونل `cloud-server` روی لپ‌تاپ پایین بیاید:
>
> ```bash
> sudo ip link set dev cloud-server mtu 1280
> ```
>
> مسیر تونلِ تودرتو است (لپ‌تاپ → هاب → pve1 → forge) و ۱۴۲۰ بعد از دو بار
> encapsulation بزرگ است. **persistent نیست** — بعد از هر ری‌استارت دوباره لازم است.
> و **ICMP روی این مسیر فیلتر است**، پس شکست `ping` هیچ چیزی دربارهٔ دسترسی ثابت
> نمی‌کند. اولین scout این نشست روی همین مرد و گزارش داد «کل زیرساخت offline است»،
> درحالی‌که هر دو مهمان `running` بودند.
>
> ### بند «دو ناسازگاری compose» بالا **منقضی شد**
>
> هر دو (و یک سومی) در `docker-compose.bazaar-standalone.yml` اصلاح و کامیت شدند —
> `a2ae0da0`. اشکال سوم که در فهرست نبود: ایمیج `postgres` بدون پیشوند
> `docker.arvancloud.ir/` بود، یعنی داکرهاب، که **از ایران ۴۰۳ می‌دهد**.
> فایل الان `docker.arvancloud.ir/postgres:18-alpine` و mount روی `/var/lib/postgresql` است.
> ---

> ---
> ## ✅ ۱۴۰۵/۰۷/۰۹ (2026-10-01) — `ayeh_db` خالص آوین شد: دو مستأجر غیرآوین حذف شدند
>
> کارت ۰۲ از `docs/bazaar/tasks/deploy-ayeh/cards/02.md`. مستأجرهای `aatilis`
> (`abe11c06-8810-49a5-9d5d-c67f387e4bd3`) و `sample-stationery`
> (`80727180-0da7-48c8-bcf6-b1e34a90a013`) با تمام داده‌شان و دو کاربرشان
> (`admin@bazaar.aatilis.ir`، `admin@sample.local`) در یک تراکنش واحد
> (`BEGIN;…COMMIT;`، مقید به دو شناسهٔ بالا، ۳۳ `DELETE` به ترتیب برگ‌به‌ریشهٔ گراف FK)
> حذف شدند. ترتیب از نگاشتِ `information_schema` درآمد، نه از حافظه، و در همان اولین
> اجرا بدون خطای FK کامیت شد.
>
> | | قبل | بعد |
> |---|---|---|
> | `Organization` | ۳ (`aaween`، `aatilis`، `sample-stationery`) | **۱** (`aaween`) |
> | `User` | ۴ | **۲** (`saeed@aaween.local`، `faezeh@aaween.local`) |
> | `Product` | ۲۳۴ (۶۲ آوین + ۱۷۱ آتیلیس + ۱ نمونه) | **۶۲** |
> | `Invoice` | ۲۹ (۸ آوین + ۲۰ آتیلیس + ۱ نمونه) | **۸** |
>
> بررسی یتیم‌ها روی هر ۳۲ جدولی که ستون `organizationId` دارد (از
> `information_schema.columns` درآمد، نه از فهرست کارت): **صفر ردیف** بیرون از
> `f9cd248a-92cf-4594-9d56-eda52ffe7a48` در هیچ‌کدام. `ProductBarcode` و `StockMove`
> ستون `organizationId` دارند ولی هیچ FK ای به `Organization` ندارند (دنورمالایزشده)؛
> هر دو هم مقید به شناسهٔ سازمان حذف شدند.
>
> اپ در تمام مدت بالا ماند (`bazaar-app`، `bazaar-postgres` ری‌استارت نشدند).
> `https://ayeh.aaween.ir/login` بعد از حذف **۲۰۰**؛ ورود `saeed@aaween.local` +
> `/api/auth/session` نشست واقعی با `role=SUPER_ADMIN` و همان `organizationId` برگرداند؛
> `/pos` **۲۰۰**. `docker logs bazaar-app --since 10m` بدون خطای تازه.
>
> **dump بازگشت (دست‌نخورده ماند):**
> `/data/bazaar-ayeh/backups/ayeh_db-before-tenant-purge-20261001_134524.dump`
> ---

> ## ✅ ۱۴۰۵/۰۹/۰۳ (2026-11-24) — `ayeh.aaween.ir` از forge به سرور دفتر منتقل شد (BZR-M33)
>
> **مبدأ حالا:** آروان ⇒ `cloud-server` (`193.151.145.132`) vhost
> `/www/server/panel/vhost/nginx/ayeh.aaween.ir.conf` (`server_name ayeh.aaween.ir ayeh.aatilis.ir`،
> گواهی `aaween.ir` ی همان هاب، non-strict) ⇒ `10.0.0.11:3007` (tunnel-dnat موجود) ⇒ `bazaar-app`
> روی **LXC 101** ی `server01` (`/data/bazaar-ayeh/`، همان نمونه‌ای که `bazaar.aatilis.ir` را هم می‌دهد).
> رکورد A ی `ayeh` (زون `aaween.ir`) را سعید دستی از `188.210.79.208` به `193.151.145.132` عوض کرد.
>
> | سنجش | نتیجه |
> |---|---|
> | داده‌ی forge | آخرین نوشتن ۲۰۲۶-۱۰-۰۱ 13:58، پیش از کپی ⇒ **همگام‌سازی لازم نبود**؛ پس از سوییچ هم بی‌تغییر |
> | LXC 101 ی `ayeh_db` | ابرمجموعه: ۴۸ جدول، ۳۴ migration، ۴ مستأجر (`aaween` + `aatilis`/`zarei`/`garajian`)؛ آوین ۶۲ محصول · ۸ فاکتور · ۲ کاربر · ۵۷ StockMove = forge |
> | لاگ هاب `ayeh.aaween.ir.log` | درخواست‌های عمومی با IP آروان رسید ⇒ سوییچ واقعی |
> | `https://ayeh.aaween.ir/` | پیش و پس هر گام ۳۰۷ ⇒ `/login`؛ `/login` ۲۰۰ |
> | مرورگر | ورود `saeed@aaween.local`، `/pos`، محصولات، ۸ فاکتور PASS (`ef28b147`) |
>
> **forge:** در 23:06Z `compose stop` شد و در 23:14Z (۲۰۲۶-۱۱-۲۳) با تأیید سعید **حذف** شد: کانتینرها،
> والیوم و ایمیج `atlas/bazaar:local`. پوشه ⇒ `/data/archive/bazaar-ayeh-removed-14050903`. شبکه‌ی
> `bazaar_bazaar-net` عمداً ماند (حذفش به iptables ی prod دست می‌زند). **بکاپ سرد نهایی** روی LXC 101:
> `/data/bazaar-ayeh/backups/forge-final-14050903/` (sha256 برابر؛ سنجیده: aaween، ۴۳ جدول، ۶۲/۸/۲).
> **برگشت:** فقط vhost هاب با `~/rollback-bzr-m33-vhost.sh` روی `cloud-server` برمی‌گردد (پشتیبان‌ها `*.bak-bzr-m33`). `ayeh.aatilis.ir` را سعید خودش زد.
>
> **کار باز:** دکمه‌ی «خروج» در UI نیست؛ پس از `/api/auth/signout`، `/pos` روی اسپینر می‌ماند
> و به `/login` نمی‌رود (گارد سمت کلاینت، middleware نیست).
> ---



> دستور کار کامل و خودبسنده. قبل از هر کاری کل این فایل را بخوان.
> **به‌روزرسانی ۱۴۰۵/۰۶/۰۶:** دیپلوی انجام و تأیید شد. سرور اکنون فایل ردیابی‌شدهٔ
> `docker-compose.etebar-onprem.yml` را اجرا می‌کند (قبلاً یک نسخهٔ محلیِ خارج از گیت بود).
>
> وضعیت سرور در ۱۴۰۵/۰۶/۰۶ (2026-08-28) بررسی شده — فرض نکن عوض شده، ولی
> چیزی که اینجا «انجام شده ✅» علامت خورده را دوباره انجام نده.
>
> ⚠️ **۱۴۰۵/۰۶/۲۲:** alias دسترسی `etebar-onprem` حذف/تغییر نام داد و دیگر
> resolve نمی‌شود. دستورهای `ssh etebar-onprem` زیر به `ssh tavonigas-remote`
> به‌روز شدند (از راه تونل وایرگارد؛ در خودِ شبکهٔ تعاونی: `tavonigas-local`).

## وضعیت فعلی — بررسی‌شده

| مورد | مقدار |
|---|---|
| دسترسی | `ssh tavonigas-remote` (کاربر `atlas`، سرور `server01-tavonigas`) |
| IP شبکهٔ محلی | `192.168.100.70` |
| مسیر دیپلوی روی سرور | `/home/atlas/projects/atlas-platform` |
| ⚠️ آن مسیر گیت **نیست** | فقط فایل‌های کپی‌شده‌اند — `git pull` وجود ندارد، فایل‌ها باید با scp/rsync منتقل شوند |
| ⚠️ رجیستری | `registry.aatilis.ir` پاسخ `502` می‌دهد — **در دسترس نیست**. هرگز `docker pull` نزن؛ ایمیج از لپ‌تاپ منتقل می‌شود |
| منابع سرور | ۶ هسته، ۱۵ گیگ رم، ۶۵ گیگ دیسک آزاد |
| پورت ۳۰۰۷ | آزاد |
| در حال اجرا | `atlas-etebar-prod`، `atlas-postgres-prod`، `atlas-redis-prod`، `atlas-minio-prod` — همه healthy |

**از قبل انجام شده — تکرار نکن:**
- ✅ دیتابیس `bazaar_db` در `atlas-postgres-prod` ساخته شده
- ✅ `BAZAAR_DATABASE_URL` و `BAZAAR_NEXTAUTH_URL=http://192.168.100.70:3007` در `.env.production` سرور اضافه شده
- ✅ بک‌آپ env گرفته شده: `.env.production.bak-before-bazaar-20260828_103125`
- **`.env.production` را دست نزن** — درست است.

---

## کارها، به همین ترتیب

### ۱. روی لپ‌تاپ — بلاک bazaar به entrypoint اضافه کن

`docker/prod/entrypoint.sh` برای هر اپ یک بلاک `if [ "$APP_NAME" = ... ]` دارد که migration
می‌زند. بلاک `bazaar` را بعد از بلاک `aatilis-panel` اضافه کن، دقیقاً هم‌شکل بلاک `mizban`
(که هم migrate می‌کند هم seed-prod را صدا می‌زند):

- `resolve_failed_migrations ./prisma.config.bazaar.ts`
- `prisma migrate deploy --config=./prisma.config.bazaar.ts`
- سپس `node ./prisma/bazaar/seed-prod.js` با `BAZAAR_DATABASE_URL` در محیط

**بدون این، کانتینر روی دیتابیس خالی بالا می‌آید و کرش می‌کند.**

### ۲. روی لپ‌تاپ — `seed-prod.js` برای bazaar بنویس

مسیر: `packages/core/database/prisma/bazaar/seed-prod.js`
عیناً از `packages/core/database/prisma/mizban/seed-prod.js` کپی و تطبیق بده:

- CommonJS خالص با `require` — ایمیج پروداکشن هیچ TS toolchain ندارد، پس `seed.ts` (که `tsx`
  می‌خواهد) به‌درد نمی‌خورد
- از `@prisma/bazaar-client` و متغیر `BAZAAR_DATABASE_URL`
- **idempotent**: اگر کاربری با نقش `SUPER_ADMIN` هست، هیچ کاری نکند و رمز موجود را عوض نکند
- اگر نبود: سازمان «آتیلیس» (slug `aatilis`) و کاربر ادمین با **رمز تصادفی** بسازد و رمز را
  در لاگ چاپ کند
- ⚠️ رمز توسعه‌ی `CHANGE-ME-bazaar-init` (در `seed.ts`) را به پروداکشن نبر

### ۳. روی لپ‌تاپ — سرویس bazaar را به compose پروداکشن اضافه کن

فایل روی سرور یک نسخهٔ **کوچک‌شده** است: فقط `etebar` + `db` + `redis` + `minio`، و
`profiles:` هم ندارد. اول بخوانش:

```bash
ssh tavonigas-remote 'cat /home/atlas/projects/atlas-platform/docker-compose.etebar-onprem.yml'
```

بلاک `bazaar` را هم‌شکل بلاک `etebar` همان فایل بنویس، با این تفاوت‌ها:

- `image: atlas/bazaar:local` و `pull_policy: never` — نه `registry.aatilis.ir`، چون رجیستری
  در دسترس نیست و هر تلاش برای pull شکست می‌خورد
- `APP_NAME: bazaar`
- `BAZAAR_DATABASE_URL: "${BAZAAR_DATABASE_URL}"`
- `NEXTAUTH_URL: "${BAZAAR_NEXTAUTH_URL}"`
- `NEXTAUTH_SECRET: "${NEXTAUTH_SECRET}"`
- `ports: - "0.0.0.0:3007:3000"` — برخلاف etebar که روی `127.0.0.1` بسته شده (چون nginx
  پروکسی‌اش می‌کند)، bazaar باید مستقیم از شبکهٔ محلی در دسترس باشد
- `depends_on: db` با شرط `service_healthy`، همان network و healthcheck و logging بلاک etebar

### ۴. روی لپ‌تاپ — ایمیج را build کن

```bash
docker build -f docker/prod/Dockerfile --build-arg APP_NAME=bazaar -t atlas/bazaar:local .
```

`docker/prod/Dockerfile` کاملاً generic است (`ARG APP_NAME`) و schema و `prisma.config` و
migrations اپ را خودش داخل ایمیج کپی می‌کند. build طولانی است. اگر خطا داد، لاگ کامل را
بخوان و رفع کن — حدس نزن.

### ۵. انتقال ایمیج به سرور

```bash
docker save atlas/bazaar:local | gzip | ssh tavonigas-remote 'gunzip | docker load'
```

ایمیج مشابه etebar حدود ۹۰۰ مگ است (فشرده حدود ۳۰۰ مگ). بعدش تأیید کن واقعاً رسیده:

```bash
ssh tavonigas-remote 'docker images | grep bazaar'
```

### ۶. کپی فایل‌های تغییرکرده به سرور

`docker-compose.etebar-onprem.yml` به‌روزشده و پوشهٔ `docker/` را به
`/home/atlas/projects/atlas-platform/` کپی کن.
**قبل از رونویسی حتماً از فایل فعلی سرور بک‌آپ بگیر** (الگوی `.bak-<تاریخ>` که سرور از قبل دارد).
`.env.production` را دست نزن.

### ۷. بالا آوردن

```bash
ssh tavonigas-remote 'cd /home/atlas/projects/atlas-platform && docker compose -f docker-compose.etebar-onprem.yml --env-file .env.production up -d --no-build bazaar'
```

⚠️ `--remove-orphans` نزن، و `up` را بدون نام سرویس نزن — هر دو etebar را می‌خوابانند.

### ۸. تأیید واقعی — نه فرض

- `docker logs atlas-bazaar-prod` — migration باید واقعاً اجرا شده و رمز ادمین چاپ شده باشد.
  **رمز را به کاربر گزارش بده.**
- جدول‌ها واقعاً ساخته شده‌اند:
  `docker exec atlas-postgres-prod psql -U atlas -d bazaar_db -c '\dt'`
- از خود سرور: `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3007/api/health` → ۲۰۰
- **از لپ‌تاپ روی شبکهٔ محلی**:
  `curl -s -o /dev/null -w "%{http_code}" http://192.168.100.70:3007/api/health` → ۲۰۰
  (مهم‌ترین تست — بستن پورت روی `0.0.0.0` را ثابت می‌کند)
- etebar آسیب ندیده: `docker ps | grep etebar` باید **همان uptime قبلی** را نشان دهد
  (یعنی ری‌استارت نشده) و `curl http://127.0.0.1:3012/api/health` → ۲۰۰

---

## قواعد

- فقط فایل‌های خودت را کامیت کن: `docker/prod/entrypoint.sh`،
  `packages/core/database/prisma/bazaar/seed-prod.js`، `docker-compose.etebar-onprem.yml`.
  درخت کاری این مخزن پر از تغییرات ناتمام نامرتبط است — قبل از stage حتماً `git status` بزن.
  `pnpm-lock.yaml` را دست نزن. کامیت اضافی یا تمیزکاری نزن.
- **سرور پروداکشن است.** هر دستوری که ممکن است etebar را قطع کند، اول از کاربر اجازه بگیر.
- اگر چیزی طبق انتظار پیش نرفت، صادقانه گزارش بده — «انجام شد» ننویس مگر واقعاً تأیید کرده باشی.

## نکتهٔ باز — اسکن با دوربین

روی `http://192.168.100.70:3007` مبدأ امن نیست، پس `getUserMedia` کار نمی‌کند و اسکن با
دوربین گوشی غیرفعال است (کامپوننت `barcode-scan-dialog.tsx` این را تشخیص می‌دهد و پیام
فارسی می‌دهد، کرش نمی‌کند). بارکدخوان USB و ورود دستی کاملاً کار می‌کنند.
nginx و Let's Encrypt از قبل روی سرور هستند (`etebar.tavonigas.ir`)، پس هر وقت دوربین لازم
شد می‌شود یک vhost با ساب‌دامنه اضافه کرد. **جزو این تسک نیست** — بدون درخواست صریح انجامش نده.
