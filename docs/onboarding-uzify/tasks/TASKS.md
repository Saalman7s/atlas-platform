# Onboarding Uzify — Tasks

> منبع فعال sessionهای بعدی. هر تسک تقریباً یک session است. قبل از شروع هر تسک، [`../architecture/OVERVIEW.md`](../architecture/OVERVIEW.md) رو بخون.

## وضعیت فعلی

**UZ-01 تا UZ-04 انجام شد، UZ-05 تست end-to-end شد (فقط noindex باقی)، UZ-06 بخشی انجام شد** (به‌روز شده ۱۴۰۵/۰۵/۳۰). `apps/onboarding-uzify` ساخته، deploy، و روی `uzify.ir` واقعی زنده است؛ `panel.uzify.ir` دست‌نخورده باقی مانده. provisioning واقعی وردپرس (`POST /api/sites`) با تست end-to-end واقعی تأیید شد — دو باگ مستقل (timeout/504 و عدم صدور SSL) پیدا و رفع شدند، به‌علاوه ۴ بهبود تکمیلی (LiteSpeed، انتخاب زبان، یوزرنیم رندوم، نمایش یک‌باره‌ی credentials) و یک باگ UI جداگانه (هاردکد `aatilis.ir`) که در جریان تستش کشف شد ArvanCloud لبه‌ی `panel.uzify.ir` رو با کش یک‌ساله serve می‌کنه؛ جزئیات کامل در چک‌لیست UZ-05. برنامه‌ریزی یکپارچه‌سازی کامل با API آروان‌کلود (برای دامنه‌ی سفارشی مشتری + purge خودکار کش) در `architecture/ARVANCLOUD_INTEGRATION.md` مستند شد (فقط تحقیق، پیاده‌سازی نشده). تسک بعدی: تکمیل UZ-05 (noindex + purge کش با API آروان)، سپس UZ-07 (wizard ثبت‌نام). تصمیمات معماری (بدون DB، CORS الگوی shaback، ساب‌دامین `panel.` نه `app.`) قبلاً گرفته شده و در `architecture/OVERVIEW.md` ثبت شده — سراغش نرو دوباره تصمیم بگیری، فقط پیاده‌سازی کن.

**بازنگری ۱۴۰۵/۰۵/۱۴:** scope از «لندینگ + ثبت‌نام» به «قیف سه‌مسیره با لایه‌ی AI» گسترش پیدا کرد. تسک‌های شروع‌نشده‌ی قبلی (مارکتینگ/wizard/handoff) شماره‌شان جابه‌جا شد تا یک بلاکر تازه‌کشف‌شده (UZ-05، دامنه‌ی سایت مشتری) جلوتر بیفتد. UZ-01 تا UZ-03 دست‌نخورده‌اند.

**ترتیب فازها:** فاز ۱ (UZ-04…UZ-10) یک MVP قابل فروش با provisioning واقعی وردپرس می‌دهد و **هیچ وابستگی‌ای به AI ندارد**. لایه‌ی AI از فاز ۲ اضافه می‌شود. مسیرهای ۲ و ۳ (کدنویسی اختصاصی، migration) در MVP فقط UI + فرم لید دارند.

---

# فاز ۱ — MVP قابل ارائه به مشتری واقعی

هدف: کاربر از `uzify.ir` وارد شود، ثبت‌نام کند، و یک سایت وردپرس **واقعاً نصب‌شده** تحویل بگیرد.

## 🔴 اولویت ۱ — زیرساخت دامنه (پیش‌نیاز همه‌چیز)

### UZ-01 — راه‌اندازی `panel.uzify.ir` (جایگزین `panel.aatilis.ir` حذف‌شده) ✅ انجام شد

**چرا:** `panel.aatilis.ir` قبلاً به‌عنوان یک vhost خام (بیرون از دیتابیس sites خود aaPanel) دستی ساخته شده بود و توسط پاک‌سازی خودکار aaPanel حذف شد.

**چه کاری انجام شد:**

- [x] `panel.uzify.ir` به‌عنوان site واقعی در aaPanel ثبت شد — از طریق API رسمی `site?action=AddSite` (`project_type=proxy`, siteId=88)، **نه فایل دستی** — پس این‌بار توسط پاک‌سازی خودکار حذف نمی‌شه.
- [x] Reverse proxy به `127.0.0.1:3016` (container `atlas-aatilis-panel-prod`) هم از طریق API رسمی `site?action=CreateProxy` وصل شد. **نکته‌ی مهم برای API این عملیات:** پارامتر `type` باید `1` باشه نه `0` — با `0` فایل proxy خالی ساخته می‌شه (کد پایتون `SetProxy` فقط برای `type==1` بدنه‌ی nginx رو تولید می‌کنه؛ این پارامتر یک toggle «فعال/غیرفعال» است، نه نوع HTTP).
- [x] SSL واقعی (Let's Encrypt) — کاربر شخصاً DNS (`uzify.ir` و `panel.uzify.ir` → `193.151.145.132`، از طریق آروان‌کلود) و صدور SSL رو انجام داد. تایید شد: `openssl s_client` نشون می‌ده issuer واقعی Let's Encrypt، معتبر تا ۲۰۲۶-۱۱-۰۱.
- [x] `.env.production`: `AATILIS_NEXTAUTH_URL=https://panel.uzify.ir` (merge امن با env واقعی سرور، بدون overwrite کردن secretهای بقیه‌ی اپ‌ها)
- [x] redeploy (فقط env عوض شد، بدون rebuild — `docker compose up -d` با env جدید، container recreate شد و healthy است)
- [x] تست: `/api/health` → 200، `/signin` → 200، `POST /api/auth/callback/credentials` با پسورد seed-شده → 401 «ایمیل یا رمز اشتباه» (یعنی endpoint درست کار می‌کنه؛ پسورد seed شده توسط کاربر عوض شده، این یک باگ نیست)
- [x] تصمیم: چون `panel.aatilis.ir` هیچ‌وقت واقعاً عمومی/ایندکس نشده بود، نیازی به redirect از دامنه‌ی قدیم نیست

**درس مهم برای UZ-02 (چون همون الگو رو باید برای onboarding-uzify هم تکرار کنیم):**
یک بار DNS رو با `dig` **روی خودِ سرور production** چک نکن — نتیجه‌ی گمراه‌کننده داد (یک override محلی، جواب درست نمی‌داد). همیشه از یک resolver عمومی واقعی چک کن: `dig +short <domain> @8.8.8.8`.

### UZ-02 — پورت prod برای `onboarding-uzify` + برنامه‌ی retarget

**تغییر نسبت به فرض اولیه:** وقتی وارد این تسک شدیم معلوم شد `uzify.ir` دیگه static placeholder نیست — همزمان با UZ-01، کاربر شخصاً DNS/SSL هر دو دامنه (`uzify.ir` و `panel.uzify.ir`) رو راه انداخت، و به‌عنوان stopgap موقت، `uzify.ir` رو هم (مثل `panel.uzify.ir`) به همون container `aatilis-panel` (پورت 3016) proxy کرد. یعنی:

- [x] SSL واقعی برای `uzify.ir` — **از قبل انجام شده** (Let's Encrypt، همراه با UZ-01)
- [x] پورت prod برای `onboarding-uzify` تعیین شد: **`3017`** (بررسی `docker-compose.prod.yml`: پورت‌های اشغال‌شده `3012, 3013, 3014, 3015, 3016, 4010, 9011`؛ `3017` آزاده)
- [ ] **باقی‌مانده — عمداً به تعویق افتاده:** retarget کردن `uzify.ir` از پورت 3016 به `3017` رو **الان انجام نده**. چون هنوز هیچ container ای روی 3017 اجرا نمی‌شه (UZ-04 هنوز شروع نشده)، retarget کردن الان یعنی `uzify.ir` از یک stopgap کارکننده (نمایش پنل) به یک 502 خالی تبدیل بشه. این retarget باید **دقیقاً همراه با اولین deploy واقعی `onboarding-uzify`** (بخشی از UZ-04) انجام بشه، نه زودتر.

**یادداشت برای UZ-04:** وقتی `apps/onboarding-uzify` ساخته و deploy شد، جزو همون تسک، proxy `uzify.ir` رو از `127.0.0.1:3016` به `127.0.0.1:3017` عوض کن (از طریق `site?action=CreateProxy` — با همون هشدار `type=1` که در UZ-01 پیدا شد، نه `type=0`).

## 🟠 اولویت ۲ — CORS روی aatilis-panel

### UZ-03 — CORS برای origin `uzify.ir` روی endpointهای عمومی aatilis-panel ✅ انجام شد

**چرا:** `onboarding-uzify` باید بتونه `POST /api/auth/signup`, `/api/auth/register`, `POST /api/sites` رو از یک origin دیگه صدا بزنه. جزئیات کامل الگو (مرجع: shaback) در [`../architecture/OVERVIEW.md`](../architecture/OVERVIEW.md#مسئله-ی-cors-چون-دو-ساب-دامین-جدا-هستند).

**Checklist:**

- [x] `apps/aatilis-panel/middleware.ts` — اضافه شد. matcher قبلاً کل `/api/*` رو exclude می‌کرد؛ سه مسیر (`/api/auth/signup`, `/api/auth/register`, `/api/sites`, `/api/sites/:path*`) عمداً به matcher اضافه شدن تا CORS branch روشون اجرا بشه، بدون این‌که منطق auth/redirect صفحات دست بخوره (چون این branch قبل از اون منطق return می‌کنه)
- [x] `Access-Control-Allow-Credentials: true` + پاسخ صحیح به `OPTIONS` preflight (204، با/بدون CORS header بسته به allowlist)
- [x] **هرگز `Access-Control-Allow-Origin: *`** — رعایت شد؛ allowlist صریح (`https://uzify.ir` هاردکد + `CORS_ALLOWED_ORIGINS` env برای origin های اضافه مثل dev)
- [x] تست واقعی روی dev (`localhost:3005`): `OPTIONS` با `Origin: https://uzify.ir` → 204 + هدرهای CORS کامل؛ همون `OPTIONS` با `Origin: https://evil.example` → 204 بدون هیچ CORS headeری (یعنی مرورگر بلاکش می‌کنه)؛ regression نداشت — صفحات محافظت‌شده هنوز redirect می‌کنن، `/api/sites` بدون Origin header هنوز عادی 200 می‌ده

## 🟡 اولویت ۳ — اسکلت اپ و زیرساخت سایت مشتری

### UZ-04 — ساخت و deploy واقعی `apps/onboarding-uzify` ✅ انجام شد

**چرا:** تا وقتی container روی 3017 بالا نیامده، نه retarget معنا دارد نه هیچ تست end-to-end ای ممکن است.

**Checklist:**

- [x] Next.js پروژه‌ی سبک، بدون Prisma/دیتابیس اختصاصی، بدون NextAuth (فقط fetch به API های پنل)
- [x] `@atlas/ui` فقط برای توکن‌ها (`css/config.reui.css` کپی‌شده از aatilis-panel) و primitiveها (Button/Card/Badge/Accordion)؛ لوگو/فاویکون از `apps/aatilis-panel/public/media/app/*`
- [x] RTL و فارسی از پایه (`<html lang="fa" dir="rtl">` در layout، فونت Vazirmatn از `next/font/google`)
- [x] `/api/health`
- [x] پورت dev: **`3008`** — نه `3007` (فرض اولیه‌ی پلن اشتباه بود: `docker-compose.dev.yml` نشون می‌داد `3002`–`3006` اشغاله، ولی `.claude/launch.json` از قبل `3007` رو برای `payroll` رزرو کرده بود، حتی با این‌که پورت واقعی docker-compose پی‌رول `3003`ه. برای جلوگیری از هر ابهامی، `3008` انتخاب شد)
- [x] `docker/prod/Dockerfile.static` (جدید — چون Dockerfile مشترک همیشه Prisma می‌خواد) + target در `docker/docker-bake.hcl` + profile در `docker-compose.prod.yml` (بدون db/redis، پورت 3017) + سرویس dev در `docker-compose.dev.yml` (پورت 3008)
- [x] `onboarding-uzify` به `scripts/deploy/turbo-build.sh` و `scripts/deploy/deploy.sh` اضافه شد (`VALID_SERVICES`/`case "$APP"`)
- [x] `.claude/launch.json` برای پیش‌نمایش local dev
- [x] **deploy واقعی روی 3017، سپس retarget پروکسی `uzify.ir` از 3016 به 3017** — با یک تفاوت نسبت به پلن اولیه: `site?action=CreateProxy` برای `uzify.ir` (برخلاف `panel.uzify.ir` در UZ-01) با HTTP 404 رد شد، چون این سایت قبلاً با یک مکانیزم دیگه (نه CreateProxy مدولار) پیکربندی شده بود — `proxy_pass` مستقیماً در `uzify.ir.conf` (که از قبل به‌عنوان site واقعی ثبت شده، id=87) با `sed` از 3016 به 3017 عوض شد؛ چون site خودش قبلاً درست ثبت شده بود (برخلاف `panel.aatilis.ir` قدیم)، این ویرایش مستقیم فایل ریسک «حذف خودکار» نداره
- [x] تایید: `https://uzify.ir/api/health` → `{"status":"ok","app":"onboarding-uzify"}`، `https://panel.uzify.ir/api/health` دست‌نخورده و سالم مونده

### UZ-05 — دامنه‌ی سایت‌های مشتری (wildcard) — **بلاکر MVP** (تست end-to-end انجام شد، فقط noindex باقی‌مانده)

**چرا:** `app/api/sites/route.ts` سایت را روی `${subdomain}.${AATILIS_PANEL_BASE_DOMAIN}` می‌سازد. پیش‌فرض این env قبلاً `aatilis.ir` بود (دامنه‌ی آژانس، بدون DNS برای این منظور) — بدون این تسک، «سایت تحویل‌شده» عملاً باز نمی‌شد.

**تصمیم نهایی دامنه:** برخلاف پیشنهاد اولیه‌ی این سند (دامنه‌ی جدا برای ایزوله‌کردن سئوی سایت‌های مشتری از برند)، تصمیم واقعی این شد که سایت‌های مشتری زیردامنه‌ی خودِ `uzify.ir` باشند (`<subdomain>.uzify.ir`) — ساده‌تر، یک دامنه‌ی کمتر برای مدیریت. ریسک قاطی‌شدن سئو با بخش noindex زیر (آیتم آخر) کنترل می‌شود.

**Checklist:**

- [x] تصمیم دامنه: `uzify.ir` (زیردامنه، نه دامنه‌ی جدا)
- [x] رکورد wildcard DNS (`*.uzify.ir` → `193.151.145.132`) — روی آروان‌کلود توسط کاربر تنظیم شد؛ با resolver عمومی تایید شد: `dig +short test123.uzify.ir @8.8.8.8` → `193.151.145.132`
- [x] `AATILIS_PANEL_BASE_DOMAIN=uzify.ir` در `.env.production` ست شد (merge امن) + به `docker-compose.prod.yml` (`AATILIS_PANEL_BASE_DOMAIN: "${AATILIS_PANEL_BASE_DOMAIN:-aatilis.ir}"`) اضافه شد + redeploy (فقط env، بدون rebuild) + تایید با `docker exec ... printenv`
- [x] **روشن شد: aaPanel هیچ site/پورت جداگانه‌ای برای این wildcard لازم ندارد** — برخلاف `uzify.ir`/`panel.uzify.ir` (که یک اپ Next.js پشت reverse proxy روی پورت ثابتند)، هر سایت مشتری یک نصب واقعی و جداگانه‌ی وردپرس است که `wp_helper.py create-site` (همون مسیر تست‌شده در AAT-03) به‌صورت خودکار، لحظه‌ی ساخت، vhost/SSL مخصوص خودش را می‌سازد
- [x] **تست واقعی end-to-end** (۱۴۰۵/۰۵/۲۹) — یک کاربر تست واقعی (`uz05-test@uzify.ir`) روی `panel.uzify.ir` ساخته شد و از پنل چند سایت واقعی ساخته شد. تست اولیه **دو باگ مستقل و جدی** پیدا کرد که هر دو رفع و روی production دیپلوی شدند:
  - **باگ ۱ — timeout/504:** `POST /api/sites` به‌صورت sync منتظر SSH provisioning (تا ۱۲۰ ثانیه) می‌ماند؛ ArvanCloud (پروکسی جلوی `panel.uzify.ir`) قبل از تمام‌شدن کار با gateway timeout کوتاه‌ترش 504 برمی‌گرداند، و خودِ دستور SSH هم گاهی از ۱۲۰ ثانیه بیشتر طول می‌کشید. **فیکس:** provisioning به fire-and-forget تبدیل شد — response فوراً با `status=PENDING` برمی‌گردد، ساخت واقعی در پس‌زمینه ادامه پیدا می‌کند و نتیجه را در همان کال‌بک (یا به‌عنوان fallback، توسط sync دوره‌ای موجود در `services/monitoring-service.ts` هر ۵ دقیقه) در DB به‌روزرسانی می‌کند؛ SSH timeout هم به ۳۰۰ ثانیه افزایش یافت چون دیگر به عمر یک HTTP request گره نخورده. ([`b6761313`](../../../apps/aatilis-panel/lib/site-provision.ts))
  - **باگ ۲ — HTTPS خراب:** `wp_helper.py create-site` (اسکریپت سفارشی روی سرور aaPanel) مستقیماً در دیتابیس sqlite پنل رکورد می‌زند و از مسیر استاندارد `panelSite.AddSite` رد نمی‌شود — تنها مسیری که در aaPanel صدور SSL خودکار (`set_ssl=1`) را پشتیبانی می‌کند. نتیجه: هر سایت ساخته‌شده تا ابد فقط HTTP بود و روی HTTPS گواهی اشتباه (`*.aatilis.ir`, fallback پیش‌فرض OpenLiteSpeed) سرو می‌شد. **فیکس:** یک دستور `apply-ssl` به `wp_helper.py` روی سرور اضافه شد (این اسکریپت خودش خارج از git این ریپو زندگی می‌کند؛ قبل از ویرایش backup گرفته شد) که دقیقاً همان دو مرحله‌ای که `panelSite._set_ssl()` انجام می‌دهد را تکرار می‌کند: `acme_v2.apply_cert_api` (صدور گواهی واقعی Let's Encrypt با چالش HTTP-01) و `panelSite.SetSSL` (نوشتن فایل‌های گواهی + فعال‌سازی SSL روی vhost). `provisionWordPressSite()` حالا بعد از `create-site` خودکار این را صدا می‌زند. ([`4af0edf0`](../../../apps/aatilis-panel/lib/site-provision.ts))
  - **تأیید نهایی:** روی یک سایت تست تازه (`uz05final2422.uzify.ir`) کل مسیر در ۶۷ ثانیه با `status=ACTIVE`, `sslEnabled=true`, گواهی معتبر Let's Encrypt و محتوای وردپرس واقعی روی HTTPS تمام شد.
  - **۴ بهبود تکمیلی** (همان روز، بعد از تأیید فیکس اصلی — [`cd9579cf`](../../../apps/aatilis-panel/app/api/sites/route.ts)):
    1. **LiteSpeed:** `create-site` همیشه سایت را با nginx می‌سازد (پیش‌فرض aaPanel)؛ یک دستور `switch-litespeed` به `wp_helper.py` اضافه شد که همان `panel_site_v2.panelSite().switch_webservice()` را صدا می‌زند که خود پنل برای دکمه‌ی «تغییر وب‌سرویس» استفاده می‌کند — فقط روی سرورهای چند-وب‌سرویسی (nginx جلو + LiteSpeed/Apache پشت روی پورت داخلی) فعال می‌شود، در غیر این صورت بی‌خطر skip می‌شود.
    2. **زبان وردپرس:** فیلد انتخاب زبان (پیش‌فرض `fa_IR`، گزینه‌های دیگر `en_US`/`ar`/`tr_TR`) به فرم ساخت سایت اضافه شد و تا `wp core download --locale=` پاس داده می‌شود.
    3. **یوزرنیم ادمین رندوم:** به‌جای هاردکد `admin`، یک یوزرنیم ۵ تا ۸ کاراکتری رندوم تولید می‌شود (`generateWpUsername`) — کاهش سطح حمله‌ی brute-force روی `wp-login.php`.
    4. **نمایش یک‌باره‌ی credentials:** دو ستون جدید در `Site` — `wpAdminUser` (دائمی، همیشه از پنل قابل مشاهده) و `wpAdminPasswordOnce` (بعد از اولین `GET /api/sites/[id]/credentials` در همان تراکنش در DB به `null` تبدیل می‌شود، دیگر هیچ‌جا قابل بازیابی نیست). صفحه‌ی جزئیات سایت یک دیالوگ برای نمایش یک‌باره‌ی این اطلاعات دارد. (migration: `add_wp_admin_credentials`)
  - همه‌ی سایت‌های تستی (`uz05verify0934`, `uz05final2422`, `uz05full4867`) و کاربر و منابع مرتبطشان (وردپرس، دیتابیس MySQL، vhost/SSL) بعد از تأیید نهایی به‌طور کامل از سرور و DB پاک‌سازی شدند.
- [x] **فرم/UI ساخت سایت هاردکد `aatilis.ir` نشون می‌داد** (۱۴۰۵/۰۵/۳۰) — پیش‌نمایش دامنه در فرم ساخت سایت، badge پسوند زیردامنه، و fallback نمایش دامنه در dashboard overview همه رشته‌ی `aatilis.ir` رو مستقیم هاردکد کرده بودند، درحالی‌که سایت واقعاً روی `AATILIS_PANEL_BASE_DOMAIN` (یعنی `uzify.ir`) ساخته می‌شد — کاربر گیج می‌شد. **فیکس:** یک `NEXT_PUBLIC_PANEL_BASE_DOMAIN` جدید اضافه شد (چون client bundle نمی‌تونه env سمت سرور رو ببینه) و تا Docker build-arg (`docker/docker-bake.hcl`, `docker/prod/Dockerfile`, `scripts/deploy/turbo-build.sh`) دنبال شد. **نکته‌ی مهم برای دیپلوی‌های بعدی:** این متغیر باید موقع build صریحاً ست بشه، وگرنه به fallback `aatilis.ir` می‌افته — `NEXT_PUBLIC_PANEL_BASE_DOMAIN=uzify.ir bash scripts/deploy/turbo-build.sh aatilis-panel --push` (فقط `.env.production` کافی نیست، چون `NEXT_PUBLIC_*` در Next.js موقع build inline می‌شه نه استارت کانتینر). ([`9406cc12`](../../../apps/aatilis-panel/app/(protected)/dashboard/sites/new/page.tsx))
- [x] **کشف و رفع نهایی: کش مرورگر (نه لزوماً کش لبه) آروان باعث دیده‌نشدن فیکس بالا شد** — بعد از دیپلوی صحیح، فایل‌های استاتیک `_next/static/*` با `Cache-Control: public, max-age=31536000, immutable` سرو می‌شدن (رفتار عادی خود Next.js برای فایل‌های content-hash‌شده). دیباگ اولیه با علامت‌های گمراه‌کننده همراه بود (به نظر می‌رسید حتی purge کامل کش آروان و خاموش/روشن‌کردن `cache_developer_mode` هم اثری نداره). **تشخیص قطعی:** با خاموش‌کردن موقت نماد ابر (`cloud`) روی رکورد DNS، ترافیک مستقیم و بدون آروان به origin رفت — و باز هم مرورگر تستی همون محتوای قدیمی رو نشون داد، درحالی‌که `curl` مستقیم به همون URL (بدون cache مرورگر) محتوای درست برمی‌گردوند. این ثابت کرد مشکل از اول **کش خودِ مرورگر تست** بوده، نه سرور و نه آروان — production همیشه درست بوده.
  - **اقدام مکمل (به پیشنهاد کاربر):** برای جلوگیری از تکرار این مشکل برای کاربران بازگشتی در آینده (و هم‌راستا با تجربه‌ی کاربر در مدیریت سایت‌های وردپرسی — کش مرورگر آروان را چون با کش قوی‌تر LiteSpeed قاطی می‌شود خاموش نگه می‌دارد)، تنظیم `cache_browser` برای کل دامنه‌ی `uzify.ir` از `default` به `0s` تغییر کرد (`PATCH /domains/uzify.ir/caching`). این روی همه‌ی زیردامنه‌های `uzify.ir` اعمال می‌شود — هم `panel.uzify.ir` هم سایت‌های وردپرسی مشتری. کش لبه‌ی آروان (`cache_status: query_string`, `cache_page_200: 12h`) دست‌نخورده و فعال ماند. تأیید شد: هدر واقعی از `max-age=31536000, immutable` به `max-age=0` تغییر کرد.
  - توکن API آروان از کاربر گرفته شد و برای این دیباگ استفاده شد؛ یکپارچه‌سازی کامل (ثبت دامنه‌ی مشتری، DNS، DDoS، SSL خودکار، bind به aaPanel) در [`architecture/ARVANCLOUD_INTEGRATION.md`](../architecture/ARVANCLOUD_INTEGRATION.md) مستند شد و **پیاده‌سازی + تست end-to-end شد (۱۴۰۵/۰۶/۰۷)** روی محیط تست local (جزئیات کامل در همان سند) — state machine کامل (`NOT_CONNECTED → CDN_REGISTERED → CDN_ACTIVE → ORIGIN_CONFIGURED → LIVE`) روی دامنه‌ی واقعی (`taegh.ir`) تست شد. **باقی‌مانده قبل از فعال‌کردن روی production:** حل مسئله‌ی rollback خودکار `wp_helper.py` روی سرور production (توضیح کامل در سند معماری، بخش «محیط تست local»).
- [ ] **noindex پیش‌فرض تا وصل‌شدن دامنه‌ی واقعی مشتری** — هر سایت وردپرسی که روی زیردامنه‌ی `uzify.ir` ساخته می‌شود، در همان `lib/site-provision.ts` با `wp option update blog_public 0` غیرقابل‌ایندکس بشود (همان آپشن «جلوگیری از نمایه‌سازی موتورهای جستجو» در Settings → Reading خود وردپرس). وقتی کاربر دامنه‌ی واقعی خودش را خرید و وصل کرد، `blog_public` به `1` برگردد. حالا که تصمیم دامنه `uzify.ir` (نه دامنه‌ی جدا) شد، این آیتم مهم‌تر از قبل است — تنها لایه‌ی محافظت سئوی برند در برابر محتوای سایت‌های مشتری

## 🟢 اولویت ۴ — محتوا و قیف

### UZ-06 — صفحات مارکتینگ (بخشی انجام شد)

**چرا:** `uzify.ir` نقطه‌ی ورود فروش است؛ تا وقتی سه مسیر و قیمت روشن نباشد، wizard مخاطبی ندارد.

**Checklist:**

- [x] هوم‌پیج: hero (با یک ویژوال انتزاعی SVG/CSS از پیش‌نمایش سایت در حال ساخت، نه اسکرین‌شات جعلی) + سه کارت مسیر با آیکون (وردپرس فعال، دو تای دیگر با badge «به‌زودی») + اثبات با آیکون‌های lucide-react به‌جای کاراکتر `✓` (چه چیزی واقعاً کار می‌کند: provisioning واقعی وردپرس، فایل‌منیجر، بک‌آپ/ریستور، DB manager) + «چطور کار می‌کند» با خط اتصال بین مراحل + CTA — بازطراحی کامل بصری در ۱۴۰۵/۰۶/۰۳: کامپوننت‌ها از یک فایل تک‌پارچه به `components/` (site-header, hero-section, hero-visual, path-cards, proof-section, how-it-works, faq-section, cta-section, site-footer) منتقل شدند، `ThemeProvider` (`next-themes` از `@atlas/ui`) به `layout.tsx` اضافه شد تا دارک‌مود واقعاً فعال باشد (قبلاً کلاس `.dark` هیچ‌وقت ست نمی‌شد). هیچ متن/ادعای جدیدی اضافه نشد، فقط ارائه‌ی بصری محتوای موجود.
- [ ] **باقی‌مانده، عمداً به تعویق افتاده:** صفحه‌ی قیمت‌گذاری — هیچ قیمت واقعی (تومان) برای `GROWTH`/`PRO`/`ENTERPRISE` در کد وجود ندارد (فقط `BASIC` در `register` route quota واقعی داره). طبق تصمیم «چیزی که با پلن واقعی هم‌خوانی ندارد ننویس»، این صفحه ساخته نشد. **پیش‌نیاز این تسک: قیمت‌گذاری واقعی تومانی برای هر پلن باید جایی تعریف بشه** (تصمیم محصولی، نه فنی)
- [x] «چطور کار می‌کند» + FAQ — به‌جای صفحه‌ی جدا، به‌عنوان بخش‌های on-page روی هوم‌پیج (تصمیم: برای یک لندینگ تک‌صفحه‌ای در این مقیاس، ساده‌تر و استانداردتر از چند route نازک)
- [x] کامپوننت‌های مارکتینگ بومی این اپ (نه کپی از داشبورد Metronic)
- [x] متادیتای سئو (`og:`/`twitter:` tags)، `sitemap.ts`، `robots.ts` (معادل Next.js برای `sitemap.xml`/`robots.txt`)
- [x] **تست responsive/دارک‌مود در ۱۴۰۵/۰۶/۰۳ واقعاً تایید شد** — ابزار مرورگر این session کار می‌کرد (فقط قابلیت اسکرین‌شات بصری در این session در دسترس نبود؛ pane قابل نمایش نشد، پس به‌جای اسکرین‌شات از بازرسی `getComputedStyle`/`getBoundingClientRect` استفاده شد): دارک‌مود با `prefers-color-scheme` سیستم به‌درستی `.dark` را روی `<html>` ست می‌کند و توکن‌های رنگ (`--background` و غیره) به‌درستی resolve می‌شوند (تست شد هم در light و هم dark)؛ در موبایل (375px) هیچ overflow افقی نیست و کارت‌های سه‌مسیر تک‌ستونه می‌شوند؛ در دسکتاپ (1280px) چیدمان hero درست RTL است (متن راست، ویژوال چپ)

### UZ-07 — Wizard: انتخاب مسیر → brief → زیردامنه → ثبت‌نام

**چرا:** قلب قیف. باید حداکثر ۴ گام باشد و در موبایل یک سوال در هر گام نشان دهد.

**Checklist:**

- [ ] گام ۱ — انتخاب مسیر (سه کارت؛ دو مسیر غیرفعال به UZ-09 می‌روند)
- [ ] گام ۲ — brief کسب‌وکار (نوع کسب‌وکار، نام، توضیح کوتاه، صفحات موردنیاز). **در MVP فقط ذخیره و انتقال می‌شود؛ مصرف‌کننده‌اش فاز ۲ است**. **تصمیم ۱۴۰۵/۰۶:** این گام باید قبل از پیاده‌سازی نهایی، از brief سبک ۴فیلدی به فرم کامل «برداشت نیاز سایت» گسترش پیدا کند — دیتامدل، منطق تصمیم دکان لایت/پرو، و محل دقیق آن در قیف در [`../features/SITE_INTAKE_FORM.md`](../features/SITE_INTAKE_FORM.md) مستند شده؛ قبل از شروع این تسک همان سند را بخوان
- [ ] گام ۳ — انتخاب زیردامنه با اعتبارسنجی مطابق `CreateSiteSchema` (۳–۳۰ کاراکتر، `^[a-z0-9][a-z0-9-]*[a-z0-9]$`) تا خطا قبل از ثبت‌نام دیده شود نه بعدش
- [ ] گام ۴ — حساب کاربری → `POST /api/auth/register` روی `panel.uzify.ir` با `credentials: 'include'`. **`register` نه `signup`** — فقط register اشتراک `BASIC` می‌سازد و بدون آن `POST /api/sites` با ۴۰۳ رد می‌شود (دلیل کامل در OVERVIEW)
- [ ] فرمت ورودی‌ها دقیقاً مطابق `registerSchema` پنل: `name ≥ 3`, `phone` ۱۰ یا ۱۱ رقم, `password ≥ 6`
- [ ] مدیریت خطا: ۴۰۹ (ایمیل تکراری) و خطای شبکه/CORS پیام‌های متفاوت و صریح داشته باشند — نه «خطای عمومی»
- [ ] state بین گام‌ها در `sessionStorage` تا رفرش، قیف را صفر نکند

### UZ-08 — Handoff به پنل + تکمیل ساخت سایت

**چرا:** onboarding نمی‌تواند `POST /api/sites` را صدا بزند (نه session دارد نه باید داشته باشد). پس سایت باید در پنل و بعد از لاگین ساخته شود، بدون این‌که کاربر حس کند چیزی را دوباره وارد می‌کند.

**Checklist:**

- [ ] بعد از register موفق → redirect به `https://panel.uzify.ir/signin?email=…&intent=…` (`intent` = زیردامنه + مسیر، فشرده و کوتاه)
- [ ] در پنل: بعد از لاگین موفق، اگر `intent` وجود داشت → مستقیم به صفحه‌ی ساخت سایت با فیلدهای پرشده، نه داشبورد خالی
- [ ] `intent` به‌عنوان ورودی غیرقابل‌اعتماد اعتبارسنجی شود (همان `CreateSiteSchema`) — چیزی از query string مستقیم به provisioning نرود
- [ ] نمایش وضعیت provisioning واقعی: تا ۱۲۰ ثانیه طول می‌کشد (`timeout` در `site-provision.ts`) — حالت انتظار واقعی لازم است، نه اسپینر بی‌پایان
- [ ] حالت `FAILED` صریح نشان داده شود با راه ادامه (تلاش مجدد/پشتیبانی)، نه پیام خام خطا
- [ ] تحویل credential وردپرس (`adminUrl`/`adminUser`/`adminPassword`) — این‌ها فقط یک‌بار در پاسخ می‌آیند؛ باید جایی امن نشان داده و ذخیره شوند
- [ ] (فاز بعد، نه الان) token-based handoff → UZ-27

### UZ-09 — مسیرهای «به‌زودی» + جمع‌آوری لید

**چرا:** دو مسیر از سه مسیر هنوز وجود ندارند. یا صادقانه علامت می‌خورند و تقاضا را اندازه می‌گیرند، یا کاربر داخل یک مسیر مرده گیر می‌کند.

**Checklist:**

- [ ] صفحه‌ی توضیح برای هر مسیر (کدنویسی اختصاصی / migration) با badge «به‌زودی»
- [ ] فرم لید ساده (ایمیل/موبایل + توضیح کوتاه نیاز) → endpoint عمومی جدید در پنل
- [ ] endpoint جدید به `CORS_API_ROUTES` **و** `matcher` در `middleware.ts` اضافه شود (وگرنه preflight بی‌صدا fail می‌شود)
- [ ] rate limit بر اساس IP روی این endpoint (تنها فرم عمومی بدون auth)
- [ ] پیام تشکر شفاف: چه اتفاقی می‌افتد و چه زمانی

### UZ-10 — سخت‌سازی و تایید end-to-end فاز ۱

**چرا:** «کار می‌کند» یعنی یک نفر بیرون از تیم بتواند کل مسیر را طی کند.

**Checklist:**

- [ ] اجرای کامل مسیر با یک کاربر واقعاً جدید: `uzify.ir` → ثبت‌نام → لاگین در پنل → سایت وردپرس نصب‌شده → باز شدن زیردامنه با HTTPS
- [ ] تایید در دیتابیس: `User` + `Subscription` + `Site` با `status = ACTIVE`
- [ ] تست موبایل واقعی (نه فقط devtools) روی کل قیف
- [ ] `pnpm typecheck` / `lint` / `build` سبز
- [ ] Lighthouse روی هوم‌پیج و اصلاح مشکلات performance/a11y
- [ ] آنالیتیکس قیف (چند نفر هر گام را رها می‌کنند) — بدون آن، بهینه‌سازی حدس‌زدن است
- [ ] `deployment/CHECKLIST.md` با نتایج واقعی به‌روزرسانی شود

---

# فاز ۲ — لایه‌ی AI پایه (ساخت سایت با AI)

هدف: brief کاربر → ساختار و محتوای فارسی روی همان وردپرس واقعی.

### UZ-11 — پکیج `packages/aatilis/ai-site` (لایه‌ی provider)

**چرا:** سرور در ایران است و دسترسی مستقیم به provider خارجی ندارد؛ و کلید API نباید هیچ‌وقت به اپ عمومی برسد. الگو از `packages/ai-print/ai-providers` گرفته می‌شود، ولی آن پکیج image-only و وابسته به `@aipp/core` است و مستقیماً قابل استفاده نیست.

**Checklist:**

- [ ] interface متنی: `generate(messages, schema?) → JSON ساخت‌یافته`
- [ ] provider اول: gateway داخلی OpenAI-compatible (base URL/مدل از env، بدون هاردکد)
- [ ] سرویس fallback با ترتیب قابل تنظیم (الگوی `AiFallbackService`)
- [ ] timeout، retry، و پیام خطای قابل‌نمایش به کاربر (نه استک خام)
- [ ] هیچ import ای از این پکیج در `apps/onboarding-uzify` — فقط پنل
- [ ] feature flag `AATILIS_AI_SITE_ENABLED` (پیش‌فرض خاموش) تا white-label تحت تاثیر نباشد

### UZ-12 — مدل‌های داده‌ی AI در schema پنل

**چرا:** جاب‌های AI طولانی‌اند و باید state داشته باشند؛ onboarding عمداً DB ندارد، پس state در پنل می‌ماند.

**Checklist:**

- [ ] مدل‌های `SiteBrief`, `AiJob`, `AiConversation`, `AiMessage` در `packages/core/database/prisma/aatilis/schema.prisma` — شکل کامل `SiteBrief` (نه ۴ فیلد MVP) در [`../features/SITE_INTAKE_FORM.md`](../features/SITE_INTAKE_FORM.md) از قبل مشخص شده؛ همان را پیاده کن تا بعداً migration اضافه لازم نشود
- [ ] scope شدن همه به `userId` (و `siteId` هرجا مربوط است)
- [ ] migration **فقط از طریق اسکریپت‌های `packages/core/database`** طبق `DATABASE_MIGRATIONS.md` — نه `prisma` خام
- [ ] ثبت مصرف توکن/هزینه‌ی هر جاب (پیش‌نیاز quota در UZ-29)

### UZ-13 — پکیج `packages/aatilis/wp-cli` (لایه‌ی اجرای امن)

**چرا:** بدون یک allowlist مرکزی، هر فیچر AI مسیر خودش را به سمت شل باز می‌کند. این تنها نقطه‌ای است که اجازه دارد به وردپرس بنویسد.

**Checklist:**

- [ ] پوشش عملیات: `post create/update`, `option update`, `menu *`, `theme install/activate`, `plugin install/activate`, `media import`
- [ ] هر آرگومان شل‌اسکیپ شود؛ **هیچ رشته‌ای از خروجی مدل مستقیم وارد `executeSSHCommand` نشود**
- [ ] بازاستفاده از `lib/ssh-client.ts` موجود، نه کلاینت SSH جدید
- [ ] هر عملیات با `siteId` و مسیر سایت scope شود (نشت بین سایت‌ها ممکن نباشد)
- [ ] تست واقعی روی یک سایت وردپرس واقعی (مالک `www`) — درس AAT-02: نوشتن باید از مسیر `sudo -u www` برود

### UZ-14 — brief → طرح → اعمال روی سایت

**چرا:** این خودِ ارزش محصول است. باید قطعی و قابل بازبینی باشد، نه یک تماس آزاد با مدل.

**Checklist:**

- [ ] schema خروجی مدل با Zod (صفحات، عنوان‌ها، بلوک‌های محتوا، منو، تنظیمات) — خروجی نامعتبر = رد، نه اعمال جزئی
- [ ] پرامپت فارسی با لحن/نوع کسب‌وکار از brief
- [ ] مترجم schema → دستورهای `wp-cli` (UZ-13)
- [ ] اجرای idempotent: تلاش مجدد نباید صفحات تکراری بسازد
- [ ] در صورت شکست میانی، وضعیت جاب صریح باشد و سایت در حالت نیمه‌کاره‌ی مبهم رها نشود
- [ ] `POST /api/ai/site/generate` در پنل، پشت auth + بررسی مالکیت سایت

### UZ-15 — صف جاب و نمایش پیشرفت

**چرا:** تولید محتوا ده‌ها ثانیه طول می‌کشد؛ request همزمان یعنی timeout و کاربر سرگردان.

**Checklist:**

- [ ] اجرای غیرهمزمان با وضعیت در `AiJob` (`PENDING`/`RUNNING`/`DONE`/`FAILED`)
- [ ] endpoint وضعیت جاب + polling در پنل
- [ ] گام‌های واقعی به کاربر نشان داده شود («نصب قالب»، «ساخت صفحه‌ی تماس») نه درصد ساختگی
- [ ] اگر onboarding هم قرار است وضعیت را نشان دهد: فقط با token جاب و افزودن endpoint به allowlist CORS

### UZ-16 — قالب‌ها، پترن‌ها و تصاویر

**چرا:** محتوای درست داخل قالب نامناسب، محصول بدی است؛ و AI نباید قالب تولید کند (تصمیم OVERVIEW).

**Checklist:**

- [ ] انتخاب و تست ۳ تا ۵ قالب بلاک RTL/فارسی‌پسند
- [ ] نگاشت نوع کسب‌وکار → قالب پیشنهادی
- [ ] نصب/فعال‌سازی از طریق `AaPanelClient` (متدهای `WpTheme`/`WpPlugin` موجود)
- [ ] تصاویر: تصمیم بین بانک تصویر آزاد و تولید تصویر (اگر تولید — بررسی بازاستفاده از `packages/ai-print/ai-providers`)
- [ ] بررسی سرعت و ظاهر موبایل خروجی نهایی روی یک سایت واقعی

---

# فاز ۳ — ویرایش با AI و دستیار هر سایت

### UZ-17 — دستیار AI در صفحه‌ی سایت (پنل)

**چرا:** بعد از ساخت، کاربر جایی برای پرسیدن و تغییر دادن لازم دارد؛ محل درستش پنل است نه onboarding (تصمیم OVERVIEW).

**Checklist:**

- [ ] تب «دستیار» در `dashboard/sites/[id]`
- [ ] تاریخچه از `AiConversation`/`AiMessage`، scope شده به سایت
- [ ] ابزارهای خواندنی اول: وضعیت سایت، لیست صفحات/پلاگین، فضای دیسک
- [ ] استریم پاسخ + حالت خطای صریح
- [ ] موبایل: چت تمام‌صفحه، نه پنل کناری فشرده

### UZ-18 — ابزارهای نویسنده + تایید + backup خودکار

**چرا:** یک تغییر اشتباه AI روی سایت زنده‌ی مشتری، از هر مزیتی گران‌تر است.

**Checklist:**

- [ ] tool-calling محدود به allowlist `packages/aatilis/wp-cli`
- [ ] هر عمل نویسنده قبل از اجرا به کاربر نشان داده و تایید گرفته شود (diff قابل فهم، نه JSON خام)
- [ ] عملیات پرخطر (حذف، تعویض قالب فعال) → backup خودکار با `services/backup-service.ts` موجود
- [ ] لاگ هر عمل در `system-log` با ذکر این‌که منشا AI بوده

### UZ-19 — عیب‌یابی با AI

- [ ] ابزارهای خواندنی: لاگ خطای وردپرس/nginx، وضعیت SSL، وضعیت سرویس‌ها
- [ ] تشخیص چند مشکل رایج (سفیدی صفحه، تداخل پلاگین، انقضای SSL) با اقدام پیشنهادی
- [ ] هرگز اجرای خودکار اقدام اصلاحی بدون تایید

### UZ-20 — پیش‌نمایش رایگان AI در onboarding

**چرا:** بیشترین اثر روی نرخ تبدیل، دیدن خروجی قبل از ثبت‌نام است. ولی این تنها سطح AI بدون auth است، پس آخر می‌آید.

**Checklist:**

- [ ] `POST /api/ai/preview` در پنل: فقط متن برمی‌گرداند، هیچ چیزی نمی‌سازد
- [ ] rate limit سخت بر اساس IP + سقف طول ورودی
- [ ] افزودن به allowlist CORS و matcher
- [ ] سقف هزینه‌ی روزانه با قطع خودکار
- [ ] CTA مستقیم از پیش‌نمایش به wizard با حفظ brief

---

# فاز ۴ — مسیر Migration

### UZ-21 — تشخیص سایت مبدا

- [ ] ورودی آدرس سایت → تشخیص وردپرس/نسخه/قالب/پلاگین‌های اصلی
- [ ] تخمین حجم و اعلام موارد غیرقابل‌انتقال قبل از شروع
- [ ] گزارش شفاف «چه چیزی منتقل می‌شود، چه چیزی نه»

### UZ-22 — انتقال فایل و دیتابیس

- [ ] provision سایت مقصد خالی (همان مسیر UZ-05/فاز ۱)
- [ ] import از طریق ابزارهای موجود `services/backup-service.ts` در جهت معکوس
- [ ] جایگزینی URL در دیتابیس (`wp search-replace`) با serialization درست
- [ ] تایید سلامت: صفحات باز می‌شوند، مدیا نمایش داده می‌شود، ورود ادمین کار می‌کند

### UZ-23 — DNS cutover

- [ ] راهنمای گام‌به‌گام برای هر ثبت‌کننده‌ی رایج
- [ ] تشخیص خودکار انجام‌شدن cutover + صدور SSL بعد از آن
- [ ] cutover **دستی می‌ماند** (تصمیم OVERVIEW) — دامنه دست کاربر است

---

# فاز ۵ — مسیر کدنویسی اختصاصی (هاستینگ container)

### UZ-24 — PoC معماری

**چرا:** قبل از هر وعده‌ای به مشتری، باید یک نمونه‌ی واقعی بالا بیاید. این تسک خروجی‌اش تصمیم است، نه فیچر.

**Checklist:**

- [ ] یک اپ نمونه در container روی `127.0.0.1:<پورت آزاد>`
- [ ] site نوع proxy در aaPanel از طریق API (`AddSite` + `CreateProxy` با `type=1` — همان مسیر UZ-01) و SSL واقعی
- [ ] تصمیم درباره‌ی منبع کد (Git self-hosted در برابر آپلود آرشیو) و محل build
- [ ] تصمیم درباره‌ی تخصیص پورت و نگهداری رجیستری پورت‌ها
- [ ] ثبت نتیجه در `architecture/OVERVIEW.md` قبل از هر کد محصولی

### UZ-25 — چرخه‌ی حیات و pipeline

- [ ] deploy/redeploy/rollback، لاگ، متغیرهای محیطی، دامنه‌ی اختصاصی
- [ ] مدل داده‌ی پروژه‌ی container ای در schema پنل
- [ ] UI مدیریت در پنل

### UZ-26 — Isolation و سقف منابع (پیش‌نیاز عمومی‌شدن)

- [ ] کاربر غیر-root داخل container، سقف CPU/RAM، quota دیسک، شبکه‌ی محدود
- [ ] بازبینی امنیتی مستقل قبل از باز شدن ثبت‌نام عمومی این مسیر
- [ ] تا قبل از تکمیل این تسک، مسیر در حالت «به‌زودی/دعوت‌نامه‌ای» می‌ماند

---

# فاز ۶ — بلوغ تجاری

### UZ-27 — Token-based handoff

- [ ] `POST /api/auth/onboarding-handoff` → token یک‌بارمصرف کوتاه‌عمر
- [ ] `GET /api/auth/handoff?token=…` در پنل → ساخت مستقیم session
- [ ] انقضای کوتاه، مصرف یک‌باره، لاگ استفاده
- [ ] جایگزینی مسیر UZ-08 بدون شکستن آن

### UZ-28 — پرداخت داخل قیف

- [ ] انتخاب پلن و پرداخت Zibal قبل از تحویل به پنل (بازاستفاده از `@aatilis/zibal` موجود)
- [ ] نگاشت پلن پرداختی به `Subscription` واقعی
- [ ] صفحات موفقیت/شکست پرداخت با پیام محصولی

### UZ-29 — quota و هزینه‌ی AI

- [ ] سقف مصرف AI بر اساس پلن، با استفاده از ثبت مصرف UZ-12
- [ ] نمایش مصرف به کاربر و رفتار مشخص هنگام رسیدن به سقف
- [ ] هشدار هزینه سمت ادمین

### UZ-30 — بلاگ و سئوی محتوایی

- [ ] بلاگ روی `uzify.ir` (MDX یا headless — تصمیم در همان تسک)
- [ ] صفحات فرود بر اساس نوع کسب‌وکار
- [ ] داده‌ی ساخت‌یافته و لینک‌سازی داخلی

---

## ✅ Definition of Done برای فاز ۱ (MVP)

- [ ] `uzify.ir` صفحه‌ی مارکتینگ واقعی نشون می‌ده (نه placeholder)، روی موبایل و دسکتاپ
- [ ] هر سه مسیر در UI دیده می‌شن؛ دو مسیر غیرفعال صادقانه «به‌زودی» علامت خورده‌ن و لید جمع می‌کنن
- [ ] ثبت‌نام از `uzify.ir` واقعاً یک `User` **و** `Subscription` در `aatilis_db` می‌سازه
- [ ] بعد از ثبت‌نام، کاربر به `panel.uzify.ir` می‌رسه، لاگین می‌کنه، و سایت وردپرسش **واقعاً نصب می‌شه**
- [ ] زیردامنه‌ی سایت ساخته‌شده با HTTPS در مرورگر باز می‌شه (UZ-05)
- [ ] `panel.uzify.ir` (نه دیگه `panel.aatilis.ir`) دامنه‌ی رسمی پنله، با SSL واقعی و ثبت درست در aaPanel (تا دوباره پاک نشه)
