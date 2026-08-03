# Onboarding Uzify — Tasks

> منبع فعال sessionهای بعدی. هر تسک تقریباً یک session است. قبل از شروع هر تسک، [`../architecture/OVERVIEW.md`](../architecture/OVERVIEW.md) رو بخون.

## وضعیت فعلی

**UZ-01 انجام شد، UZ-02 تقریباً کامل شد** (۱۴۰۵/۰۵/۱۳) — فقط یک آیتم عمداً به تعویق افتاده (retarget پروکسی `uzify.ir` به پورت `3017`، همراه با UZ-04 انجام می‌شه، نه زودتر). بقیه‌ی تسک‌ها هنوز شروع نشده. تصمیمات معماری (بدون DB، CORS الگوی shaback، ساب‌دامین `panel.` نه `app.`) قبلاً گرفته شده و در `architecture/OVERVIEW.md` ثبت شده — سراغش نرو دوباره تصمیم بگیری، فقط پیاده‌سازی کن.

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

### UZ-03 — CORS برای origin `uzify.ir` روی endpointهای عمومی aatilis-panel

**چرا:** `onboarding-uzify` باید بتونه `POST /api/auth/signup`, `/api/auth/register`, `POST /api/sites` رو از یک origin دیگه صدا بزنه. جزئیات کامل الگو (مرجع: shaback) در [`../architecture/OVERVIEW.md`](../architecture/OVERVIEW.md#مسئله-ی-cors-چون-دو-ساب-دامین-جدا-هستند).

**Checklist:**

- [x] `apps/aatilis-panel/middleware.ts` — اضافه شد. matcher قبلاً کل `/api/*` رو exclude می‌کرد؛ سه مسیر (`/api/auth/signup`, `/api/auth/register`, `/api/sites`, `/api/sites/:path*`) عمداً به matcher اضافه شدن تا CORS branch روشون اجرا بشه، بدون این‌که منطق auth/redirect صفحات دست بخوره (چون این branch قبل از اون منطق return می‌کنه)
- [x] `Access-Control-Allow-Credentials: true` + پاسخ صحیح به `OPTIONS` preflight (204، با/بدون CORS header بسته به allowlist)
- [x] **هرگز `Access-Control-Allow-Origin: *`** — رعایت شد؛ allowlist صریح (`https://uzify.ir` هاردکد + `CORS_ALLOWED_ORIGINS` env برای origin های اضافه مثل dev)
- [x] تست واقعی روی dev (`localhost:3005`): `OPTIONS` با `Origin: https://uzify.ir` → 204 + هدرهای CORS کامل؛ همون `OPTIONS` با `Origin: https://evil.example` → 204 بدون هیچ CORS headeری (یعنی مرورگر بلاکش می‌کنه)؛ regression نداشت — صفحات محافظت‌شده هنوز redirect می‌کنن، `/api/sites` بدون Origin header هنوز عادی 200 می‌ده

## 🟡 اولویت ۳ — اسکلت اپ

### UZ-04 — ساخت `apps/onboarding-uzify`

**Checklist:**

- [ ] Next.js پروژه‌ی سبک، بدون Prisma/دیتابیس اختصاصی، بدون NextAuth (فقط fetch به API های پنل)
- [ ] استفاده از `@atlas/ui` برای رنگ/فونت/توکن‌های برند Uzify (لوگو/فاویکون که در `aatilis-panel` ساخته شده رو به‌عنوان مرجع ببین)
- [ ] اضافه کردن به `docker/docker-bake.hcl` (یک target جدید، مثل الگوی ۶ appهای موجود)
- [ ] اضافه کردن profile در `docker-compose.prod.yml` (بدون نیاز به db/redis — استاتیک است)
- [ ] `.claude/launch.json` برای پیش‌نمایش local dev (اگر لازم شد)
- [ ] پورت dev اختصاصی (چک کن با پورت‌های موجود تداخل نداشته باشه)

## 🟢 اولویت ۴ — محتوا و flow

### UZ-05 — صفحات مارکتینگ

- [ ] هوم‌پیج (پیشنهاد فروش، ویژگی‌ها، CTA ثبت‌نام)
- [ ] صفحه‌ی قیمت‌گذاری (پلن‌ها — از مدل `Subscription`/`PlanType` موجود در aatilis-panel الهام بگیر، هاردکد نکن چیزی که با پلن‌های واقعی هم‌خوانی نداره)
- [ ] (اختیاری فاز بعد) بلاگ

### UZ-06 — Wizard ثبت‌نام + انتخاب نوع سایت

- [ ] فرم ثبت‌نام → `POST /api/auth/signup` روی `panel.uzify.ir` (cross-origin، به کمک UZ-03)
- [ ] انتخاب نوع سایت / اطلاعات اولیه → `POST /api/sites`
- [ ] مدیریت خطا: چون این call ها cross-origin هستن، پیام خطای شبکه رو واضح نشون بده (نه فقط "خطای عمومی")

### UZ-07 — Session Handoff (نسخه‌ی اول: ساده)

- [ ] بعد از signup موفق → redirect به `https://panel.uzify.ir/signin` (کاربر یک‌بار دیگه لاگین می‌کنه)
- [ ] (فاز بعد، نه الان) token-based handoff — طبق طرح در `architecture/OVERVIEW.md`

## ✅ Definition of Done برای کل این فاز

- [ ] `uzify.ir` صفحه‌ی مارکتینگ واقعی نشون می‌ده (نه placeholder)
- [ ] ثبت‌نام از `uzify.ir` واقعاً یک `User` واقعی در دیتابیس `aatilis_db` می‌سازه
- [ ] بعد از ثبت‌نام، کاربر به `panel.uzify.ir` می‌رسه و می‌تونه لاگین کنه
- [ ] `panel.uzify.ir` (نه دیگه `panel.aatilis.ir`) دامنه‌ی رسمی پنله، با SSL واقعی و ثبت درست در aaPanel (تا دوباره پاک نشه)
