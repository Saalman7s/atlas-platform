# یکپارچه‌سازی با API آروان‌کلود — بررسی فنی + پیاده‌سازی

**وضعیت:** پیاده‌سازی شد و end-to-end تست شد (۱۴۰۵/۰۶/۰۷، روی محیط تست local — رجوع کن به «محیط تست local» پایین همین سند). کد اصلی:
- [`apps/aatilis-panel/lib/arvancloud.ts`](../../../apps/aatilis-panel/lib/arvancloud.ts) — کلاینت خام API آروان
- [`apps/aatilis-panel/lib/domain-connect.ts`](../../../apps/aatilis-panel/lib/domain-connect.ts) — state machine (`startDomainConnection`, `pollDomainConnection`, `bindDomainToSite`)
- [`apps/aatilis-panel/app/api/sites/[id]/custom-domain/route.ts`](../../../apps/aatilis-panel/app/api/sites/[id]/custom-domain/route.ts) — API عمومی (GET وضعیت + POST شروع اتصال)
- [`apps/aatilis-panel/services/domain-connect-poller.ts`](../../../apps/aatilis-panel/services/domain-connect-poller.ts) — پولینگ پس‌زمینه (هر اتصال در حال پیشرفت، مستقل از باز بودن تب کاربر)
- [`apps/aatilis-panel/components/sites/custom-domain-card.tsx`](../../../apps/aatilis-panel/components/sites/custom-domain-card.tsx) — UI در صفحه‌ی جزئیات سایت

**چرا این سند:** در جریان دیباگ UZ-05 (SSL خودکار سایت‌های وردپرسی) مشخص شد ArvanCloud CDN جلوی `panel.uzify.ir` قرار داره و کش لبه‌اش می‌تونه محتوای قدیمی رو حتی بعد از دیپلوی صحیح serve کنه — و برای رفعش نیاز به purge از طریق API آروان بود. همون‌جا این بحث بزرگ‌تر مطرح شد: چون **دامنه‌های سفارشی مشتری هم قراره از طریق آروان‌کلود مدیریت بشن**، باید یکپارچگی کامل با API آروان طراحی و مستند بشه تا بعداً پیاده‌سازی شود.

## مدل کسب‌وکار (طبق توضیح مستقیم صاحب پروژه)

1. مشتری یک دامنه‌ی خودش رو داره (خریده یا می‌خواد بخره).
2. ما در پنل درخواست ثبت آن دامنه در CDN آروان رو می‌زنیم؛ آروان یک سری رکورد DNS/nameserver برمی‌گردونه.
3. **کاربر** باید DNS دامنه‌ش رو روی اون مقادیر تنظیم کنه:
   - اگر خودش بلده، راهنمایی می‌کنیم کجا بره و چیکار کنه (مثل UZ-23 فعلی — راهنمای گام‌به‌گام هر ثبت‌کننده).
   - اگر نتونه، بسته به پلن پشتیبانی که در پنل خریده، خودمون براش انجام می‌دیم (یعنی نیاز به دسترسی موقت به پنل ثبت‌کننده‌ی دامنه‌ی کاربر — این بخش فرایندی/پشتیبانی است، نه API).
4. وقتی CDN روی آروان برای اون دامنه فعال شد (یعنی DNS واقعاً propagate و تأیید شده)، از این نقطه به بعد **همه‌چیز خودکار و توسط پنل ماست**:
   - تنظیم origin IP روی IP سرور aaPanel ما (رکورد A با `cloud: true`)
   - فعال/غیرفعال‌سازی DDoS protection (حالت‌های JS challenge / cookie challenge / خاموش)
   - فعال/غیرفعال‌سازی کش (caching)
   - روشن/خاموش کردن "نماد ابر" (`cloud` روی رکورد DNS) برای دریافت SSL مستقیم از آروان (`certificate_mode: managed`)
   - تغییر origin IP در صورت جابجایی سایت مشتری به سرور دیگر
   - ساخت خودکار vhost/SSL روی سرور aaPanel برای دامنه‌ی سفارشی (شبیه همون کاری که `wp_helper.py`+`apply-ssl` برای زیردامنه‌های `uzify.ir` انجام می‌ده — رجوع کنید به [`site-provision.ts`](../../../apps/aatilis-panel/lib/site-provision.ts))
   - مانیتور وضعیت DNS/CDN و به‌روزرسانی status در dashboard کاربر (Pending / Active / Failed)

این دقیقاً یک تصفیه‌ی (refinement) روی تصمیم موجود UZ-23 («DNS cutover دستی می‌ماند») است — بخش «تنظیم DNS توسط کاربر» دستی/راهنمایی‌شده باقی می‌مونه (تصمیم درست، دامنه دست کاربره)، ولی **همه‌ی کارهای بعد از فعال‌شدن CDN** (که قبلاً در OVERVIEW مبهم بود) حالا مشخصاً از طریق API آروان خودکار می‌شن.

## خلاصه‌ی API آروان‌کلود مرتبط (CDN API v4.0)

منبع: `https://www.arvancloud.ir/api/cdn/4.0` (اسپک OpenAPI رسمی، نسخه‌ی سندشده در زمان نوشتن این فایل: 4.180.1). Auth scheme در داکیومنت با نام `UserTokenApiKey` مشخص شده.

**تأیید شد با تست واقعی (۱۴۰۵/۰۵/۳۰):**
- هدر: `Authorization: Apikey <token>`
- Base URL واقعی: `https://napi.arvancloud.ir/cdn/4.0` (نه دامنه‌ی مستندات)
- endpoint جدیدتر purge (نه نسخه‌ی deprecated `DELETE`): `POST /domains/{domain}/caching/purge` با body `{purge, purge_urls}` — HTTP 202 (async) برمی‌گردونه، برخلاف نسخه‌ی deprecated که HTTP 200 می‌ده ولی همیشه مؤثر نبود در تست ما.
- توکن روی اکانتی تست شد که ۳۸ دامنه داره، از جمله `uzify.ir`.

### ۱. ثبت دامنه در CDN

| عملیات | متد + مسیر |
|---|---|
| ساخت دامنه‌ی جدید در CDN | `POST /domains/dns-service` — body: `{domain, domain_type: "full"\|"partial", plan_level: 0..4, import_dns_records: true}` |
| گرفتن اطلاعات/وضعیت دامنه | `GET /domains/{domain}` — شامل `status`, `current_ns`, `ns_keys`, `dns_cloud` |
| چک شدن NS برای تشخیص فعال‌بودن | `GET /domains/{domain}/ns-keys/check` — این همون endpoint برای پولینگ «آیا کاربر DNS رو درست تنظیم کرده؟» |
| حذف دامنه از CDN | `DELETE /domains/{domain}` |

`domain_type: "partial"` برای زیردامنه با روش CNAME setup (بدون نیاز به تغییر NS کل دامنه) — می‌تونه گزینه‌ی ساده‌تری برای کاربرانی باشه که نمی‌خوان NS کل دامنه‌شون رو عوض کنن؛ نیاز به بررسی محصولی داره کدوم روش پیش‌فرض بشه.

### ۲. مدیریت رکورد DNS (تنظیم origin IP + نماد ابر)

| عملیات | متد + مسیر |
|---|---|
| لیست رکوردها | `GET /domains/{domain}/dns-records` |
| ساخت رکورد جدید (مثلاً A-Record برای origin) | `POST /domains/{domain}/dns-records` — body شامل `type: "a"`, `name`, `value: [...]`, `ttl`, **`cloud: true/false`** (پروکسی از طریق آروان یا نه) |
| آپدیت رکورد | `PUT /domains/{domain}/dns-records/{id}` — **نکته‌ی مهم (تأیید شده با تست واقعی):** این PUT کل رکورد رو جایگزین می‌کنه، نه فقط فیلدهای داده‌شده. اگر `type`/`name` رو نفرستی، API به‌جای خطای واضح یه **302 redirect به `/` برمی‌گردونه** که باعث `fetch failed (redirect count exceeded)` تو Node می‌شه — گیج‌کننده و دیباگش وقت‌گیره. همیشه رکورد کامل (`type`, `name`, `value`, `ttl`, `cloud`) بفرست، نه partial. |
| **تغییر وضعیت "نماد ابر" روی رکورد موجود** | `PUT /domains/{domain}/dns-records/{id}/cloud` — body: `{cloud: true\|false}` — این دقیقاً همون toggle-ای هست که کاربر در پیام خودش بهش اشاره کرد |
| حذف رکورد | `DELETE /domains/{domain}/dns-records/{id}` |

تنظیم origin IP = ساخت/آپدیت یک رکورد A با `value` روی IP سرور aaPanel (`193.151.145.132`) و `cloud: true`.

### ۳. کش (Caching)

| عملیات | متد + مسیر |
|---|---|
| خواندن تنظیمات کش | `GET /domains/{domain}/caching` |
| تغییر تنظیمات کش | `PATCH /domains/{domain}/caching` — کلیدهای اصلی: `cache_status: "off"\|"uri"\|"query_string"` (کش لبه)، `cache_page_200`/`cache_page_any` (مدت کش صفحات)، **`cache_browser: "default"\|"0s"\|...\|"30d"`** (دستور کش به خودِ مرورگر کاربر، مستقل از کش لبه) |
| Purge کش (کل سایت / URL خاص) | `POST /domains/{domain}/caching/purge` — body: `{purge: "all"\|"individual"\|"tags", purge_urls: [...]}` — تأیید شد کار می‌کنه (HTTP 202، async). نسخه‌ی قدیمی‌تر `DELETE /domains/{domain}/caching?purge=...` هم هست ولی deprecated است. |

### ۴. حفاظت DDoS (JS/Cookie Challenge)

| عملیات | متد + مسیر |
|---|---|
| خواندن تنظیمات DDoS | `GET /domains/{domain}/ddos/settings` |
| تغییر تنظیمات DDoS | `PATCH /domains/{domain}/ddos/settings` — کلید اصلی: `protection_mode: "off"\|"cookie"\|"javascript"\|"captcha"` |

دقیقاً منطبق با چیزی که کاربر خواسته بود: «فعالسازی ddos مربوط به js challenge یا cookie challenge یا غیرفعال کردنش».

### ۵. SSL/TLS (نماد ابر برای گواهی مستقیم آروان)

| عملیات | متد + مسیر |
|---|---|
| خواندن تنظیمات SSL | `GET /domains/{domain}/ssl` |
| تغییر تنظیمات SSL | `PATCH /domains/{domain}/ssl` — کلیدهای مهم: `certificate_mode: "managed"` (گواهی مدیریت‌شده توسط آروان، نیازی به acme_v2 خودمون نداره)، `ssl_status`, `https_redirect`, `hsts_status` |

**نکته‌ی معماری مهم:** اگر دامنه‌ی سفارشی مشتری از طریق آروان با `cloud: true` پروکسی بشه و `certificate_mode: managed` باشه، دیگه نیازی به مکانیزم `apply-ssl` (Let's Encrypt دستی روی سرور aaPanel، مستندشده در [`site-provision.ts`](../../../apps/aatilis-panel/lib/site-provision.ts)) برای اون دامنه‌ی خاص نیست — SSL بین کاربر و آروان مدیریت می‌شه، و بین آروان و سرور ما (origin) می‌تونه HTTP ساده یا یک گواهی origin جدا باشه. این دو مسیر SSL (زیردامنه‌ی `uzify.ir` بدون آروان جلوش، در برابر دامنه‌ی سفارشی مشتری با آروان جلوش) باید به‌صراحت در پیاده‌سازی از هم تفکیک بشن.

## مدل پیشنهادی state machine برای دامنه‌ی سفارشی مشتری

```
NOT_CONNECTED
   │  (کاربر دامنه رو در پنل وارد می‌کنه)
   ▼
CDN_REGISTERED        — POST /domains/dns-service انجام شده، NS/رکوردهای لازم به کاربر نمایش داده شده
   │  (پولینگ دوره‌ای GET /domains/{domain}/ns-keys/check یا GET /domains/{domain})
   ▼
CDN_ACTIVE             — DNS کاربر تأیید شده، آروان CDN رو فعال کرده
   │  (خودکار توسط پنل: A-record با cloud:true → IP سرور ما)
   ▼
ORIGIN_CONFIGURED
   │  (خودکار: vhost/SSL روی aaPanel + PATCH /domains/{domain}/ssl با managed)
   ▼
LIVE                   — سایت از طریق دامنه‌ی سفارشی مشتری در دسترسه
```

این دقیقاً معادل چیزیه که `Site.status` فعلاً برای provisioning زیردامنه پوشش می‌ده (`PENDING → ACTIVE/FAILED`, رجوع به [`schema.prisma`](../../../packages/core/database/prisma/aatilis/schema.prisma))، ولی برای دامنه‌ی سفارشی به یک state machine دقیق‌تر نیاز داره چون بخشی از فرایند (تنظیم DNS) دست کاربره و می‌تونه روزها طول بکشه.

## سوالات باز / تصمیمات محصولی لازم (قبل از پیاده‌سازی)

- **پیش‌فرض کش لبه (`cache_status`):** روشن باشه یا خاموش؟ برای سایت‌های وردپرسی معمولاً کش روشن بهتره، ولی ممکنه با تغییرات محتوای تازه تداخل کنه.
- **تصمیم گرفته‌شده برای `cache_browser`:** باید **خاموش** (`"0s"`) باشه برای سایت‌های وردپرسی — چون خودِ LiteSpeed کش مرورگر قوی‌تری داره و کش مرورگر آروان باهاش قاطی/تداخل می‌کنه (تجربه‌ی عملی کاربر + تأیید شده در دیباگ امروز روی خود `panel.uzify.ir`، جزئیات در چک‌لیست UZ-05). کش لبه (`cache_status`) از این تصمیم جدا و می‌تونه روشن بمونه. این باید در provisioning هر دامنه‌ی سفارشی مشتری هم اعمال بشه (`PATCH /domains/{domain}/caching` با `{cache_browser: "0s"}`).
- **پیش‌فرض DDoS:** حالت `off` امن‌تر برای شروع (تجربه‌ی کاربری بدون اصطکاک) یا `cookie` به‌عنوان یک لایه‌ی حداقلی پیش‌فرض؟
- **تصمیم گرفته‌شده برای `plan_level` و مدل مالی (۱۴۰۵/۰۵/۳۰):** برای همه‌ی دامنه‌های مشتری فقط **پلن پایه‌ی رایگان آروان** گرفته می‌شه (`plan_level: 0`/Traffic یا معادل رایگان‌ترین سطح) — چیزی از کیف‌پول مشتری کسر نمی‌شه مگر خودش صریحاً بخواد پلن بالاتر بخره (فعلاً منطقی نیست تا رشد خوبی نکرده‌ایم). سقف قوانین/محدودیت‌ها (تعداد rule، نرخ درخواست و...) هم همون سقف پلن پایه می‌مونه. در آینده اگر CDN/DNS خودمون رو راه انداختیم این تصمیم می‌تونه عوض بشه، ولی فعلاً پلن پایه‌ی آروان کاملاً کافی و رایگانه.
  - **نکته‌ی فنی برای پیاده‌سازی:** طبق مستندات API (`POST /domains/dns-service`)، `domain_type: "partial"` (روش CNAME setup برای زیردامنه) نیاز به Growth plan یا بالاتر داره — یعنی روی پلن Traffic/پایه‌ی رایگان کار نمی‌کنه. چون دامنه‌ی مشتری معمولاً دامنه‌ی root خودشه نه یک زیردامنه‌ی متصل به ما، احتمالاً باید همیشه از `domain_type: "full"` استفاده بشه (که این محدودیت رو نداره) — این باید موقع پیاده‌سازی واقعی تأیید بشه.
- **سطح پشتیبانی و تنظیم دستی DNS:** باید مشخص بشه کدوم پلن‌های پشتیبانی شامل «ما DNS رو براتون تنظیم می‌کنیم» می‌شن، و این فرایند (نیاز به گرفتن دسترسی موقت به پنل ثبت‌کننده‌ی دامنه‌ی کاربر) چطور و کجا مستند و تأیید بشه (امنیتی/مسئولیتی).
- ~~فرمت دقیق هدر Authorization~~ — تأیید شد، بالا مستند شد.
- ~~Purge cache endpoint جدید~~ — تأیید شد، بالا مستند شد.

## مرحله‌ی ۶: bind کردن دامنه به سایت روی aaPanel (`bind-domain`)

مرحله‌ی `ORIGIN_CONFIGURED → LIVE`. یک دستور جدید به `wp_helper.py` (اسکریپت skill `wordpress_deploy` روی خود سرور aaPanel، نه در این ریپو — رجوع کن به «محیط تست local» پایین) اضافه شد: `bind-domain`، ورودی `{s_id, new_domain, set_primary}`.

به‌جای دستکاری دستی nginx conf، از متد خودِ aaPanel استفاده می‌کنه — دقیقاً همون مسیری که دکمه‌ی «افزودن دامنه» در پنل aaPanel صدا می‌زنه:
- `panelSite.panelSite().AddDomain(get)` (`/www/server/panel/class/panelSite.py`) — `server_name` رو در nginx conf سایت اضافه می‌کنه، رکورد `domain` رو در دیتابیس پنل ثبت می‌کنه، nginx/apache/OLS رو reload می‌کنه.
- بعدش گواهی SSL برای `new_domain` با همون الگوی `apply-ssl` موجود (HTTP-01 از طریق `acme_v2` + `panelSite().SetSSL()`) گرفته می‌شه — این مرحله best-effort است؛ اگه fail بشه (مثلاً چون DNS/CDN هنوز واقعاً به این سرور نمی‌رسه) کل عملیات fail نمی‌شه، فقط `ssl_applied: false` برمی‌گرده.
- اگه `set_primary: true`، از طریق wp-cli مقادیر `siteurl`/`home` وردپرس به دامنه‌ی جدید تغییر می‌کنه.

## محیط تست local (این همون laptop است، نه یک سرور جدا)

**تصمیم صاحب پروژه (۱۴۰۵/۰۶/۰۷):** همین لپ‌تاپ dev، یک نصب aaPanel واقعی و مشابه production داره که مخصوص تست Claude ساخته شده — قبل از هر تغییری روی سرور production واقعی (`193.151.145.132` / `cloud-jump` در `~/.ssh/config`)، باید کامل روی این محیط تست بشه. **کاملاً فضای تستیه، هیچ داده‌ی واقعی مشتری روش نیست، نصب/کانفیگ هرچی لازم باشه آزاده.**

- از داخل کانتینر dev (`atlas-aatilis-panel-dev`)، `SSH_HOST=host.docker.internal` → همین لپ‌تاپ (`saeed@localhost`، پورت ۲۲).
- `bind-domain`/`apply-ssl`/`switch-litespeed` روی `wp_helper.py` این سرور دستی sync شدن (۱۴۰۵/۰۶/۰۷) — نسخه‌ی مبنا از بکاپ production (`wp_helper.py.bak-20260825175800`) گرفته شد و `cmd_bind_domain` بهش اضافه شد. فایل خود لپ‌تاپ: `/www/server/panel/data/agent/skills/wordpress_deploy/script/wp_helper.py`.
- **یافته‌ی مهم حین دیباگ:** روی production، دستورهای دستی‌اضافه‌شده به `wp_helper.py` (`apply-ssl`, `switch-litespeed`, `bind-domain`) در جریان همین session **ناپدید شدن** — فایل زنده از ۸۴۶ خط (نسخه‌ی ۲۵ مرداد با apply-ssl+switch-litespeed) به ۷۰۷ خط (نسخه‌ی قدیم‌تر ۲۰ مرداد، بدون هیچ‌کدوم) برگشت، در حالی‌که mtime فایل و بکاپ‌های موجود نشون می‌ده این یه rollback خودکاره (احتمالاً مکانیزم sync/self-heal اسکیل‌های aaPanel که فایل رو در برابر تغییر دستی «تعمیر» می‌کنه)، نه یه edit تصادفی. **یعنی هر سفارشی‌سازی دستی `wp_helper.py` روی production ناپایداره و می‌تونه بی‌خبر برگرده.** قبل از فعال‌کردن `bind-domain` روی production واقعی، این مکانیزم باید شناسایی و یا غیرفعال بشه، یا یک راه دیپلوی پایدارتر (مثلاً یک اسکریپت جدا که خودِ aaPanel بهش دست نمی‌زنه، به‌جای ادیت مستقیم فایل vendor) پیدا بشه. بکاپ‌های production فعلاً دست‌نخورده باقی موندن (`wp_helper.py.bak-*` کنار فایل اصلی).

## ارتباط با کارهای موجود

- تصفیه‌کننده‌ی [UZ-23 (`tasks/TASKS.md`)](../tasks/TASKS.md) — بخش «cutover دستی می‌ماند» هنوز درسته برای مرحله‌ی تنظیم DNS توسط کاربر، ولی این سند مشخص می‌کنه بعدش چی خودکار می‌شه.
- مکمل [`apps/aatilis-panel/lib/site-provision.ts`](../../../apps/aatilis-panel/lib/site-provision.ts) — که فعلاً فقط زیردامنه‌های `*.uzify.ir` (بدون آروان جلوشون) رو provision می‌کنه؛ پیاده‌سازی این سند یک مسیر دوم و موازی برای دامنه‌ی سفارشی مشتری اضافه می‌کنه.
- کد purge کشِ استفاده‌شده در دیباگ امروز (کش CDN خود `panel.uzify.ir`) اولین استفاده‌ی عملی از این API خواهد بود و می‌تونه پایه‌ی پیاده‌سازی این بخش قرار بگیره.

---

**تاریخ نوشتن:** ۱۴۰۵/۰۵/۳۰ — در جریان دیباگ UZ-05 (کش CDN که مانع دیدن فیکس دامنه‌ی داینامیک می‌شد)
