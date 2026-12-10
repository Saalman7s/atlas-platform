# اعلان پوش رشدانه — راهنمای استقرار

این فایل فقط کارهای لازم برای فعال کردن اعلان مرورگر در محیط استقرار را می‌گوید.

## ۱. متغیرهای محیطی

این سه متغیر را در محیط سرور تنظیم کنید (نه داخل `git`):

| متغیر | نمونه | توضیح |
|---|---|---|
| `VAPID_PUBLIC_KEY` | `BA...` (۸۷ کاراکتر base64url) | کلید عمومی؛ به مرورگر داده می‌شود |
| `VAPID_PRIVATE_KEY` | `...` (۴۳ کاراکتر base64url) | کلید خصوصی؛ فقط روی سرور می‌ماند |
| `VAPID_SUBJECT` | `mailto:admin@example.com` | تماس مدیر؛ باید `mailto:` یا `https:` باشد |

اگر کلیدها تنظیم نشده باشند، برنامه کار می‌کند ولی پوش فرستاده نمی‌شود. اعلان درون‌برنامه‌ای همچنان ساخته می‌شود.

ساخت کلیدها (یک بار، بدون چاپ مقدارها):

```bash
cd apps/roshdaneh
node -e "
const crypto=require('crypto'), fs=require('fs');
const {publicKey,privateKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const pub=publicKey.export({format:'jwk'}), priv=privateKey.export({format:'jwk'});
const raw=Buffer.concat([Buffer.from([4]),Buffer.from(pub.x,'base64url'),Buffer.from(pub.y,'base64url')]).toString('base64url');
fs.appendFileSync('.env.local','\nVAPID_PUBLIC_KEY='+raw+'\nVAPID_PRIVATE_KEY='+priv.d+'\nVAPID_SUBJECT=mailto:admin@example.com\n');
"
```

کلیدها را عوض نکنید، وگرنه همهٔ اشتراک‌های قبلی از کار می‌افتند.

## ۲. HTTPS الزامی است

مرورگرها پوش و سرویس‌ورکر را فقط در «بافت امن» فعال می‌کنند:

- `https://...` کار می‌کند.
- `http://localhost` و `http://127.0.0.1` کار می‌کند.
- آدرس HTTP روی شبکهٔ داخلی (مثل `http://192.168.254.32:3022`) **کار نمی‌کند**.

برای استقرار، برنامه را پشت پروکسی HTTPS بگذارید (Nginx، Caddy یا مشابه) و همان دامنهٔ HTTPS را به کاربر بدهید.

## ۳. سرویس‌ورکر

فایل `apps/roshdaneh/public/sw.js` باید از ریشهٔ دامنه در دسترس باشد: `https://<domain>/sw.js`.

در پروکسی:

- مسیر `/sw.js` را به برنامه بفرستید.
- آن را کش نکنید (`Cache-Control: no-cache`) تا نسخهٔ تازه به کاربر برسد.
- نوع پاسخ باید `application/javascript` باشد.

## ۴. آدرس‌های مجاز اشتراک

مسیر `POST /api/push/subscribe` فقط این میزبان‌ها را می‌پذیرد و بقیه را با کد ۴۰۰ رد می‌کند:

- `fcm.googleapis.com` و `android.googleapis.com` (کروم و اج)
- `updates.push.services.mozilla.com` و `push.services.mozilla.com` (فایرفاکس)
- `web.push.apple.com` و `*.push.apple.com` (سافاری)
- `*.notify.windows.com` (ویندوز)

آدرس باید `https` باشد. آدرس HTTP، localhost، IP داخلی و هر دامنهٔ ناشناس رد می‌شود.

## ۵. رفتار ارسال

- اعلان درون‌برنامه‌ای همیشه و بلافاصله در دیتابیس ساخته می‌شود.
- برای هر دستگاه یک ردیف در جدول `PushJob` ساخته می‌شود. این کار فقط یک نوشتن در دیتابیس است و منتظر سرویس پوش نمی‌ماند.
- یک worker در همان پروسه هر ۵ ثانیه jobهای آماده را می‌خواند و می‌فرستد. worker هنگام بالا آمدن سرور (`instrumentation.ts`) شروع می‌شود.
- هر ارسال حداکثر ۵ ثانیه صبر می‌کند.
- job ناموفق دوباره تلاش می‌شود: ۱۰ ثانیه، ۱ دقیقه، ۵ دقیقه، ۳۰ دقیقه، ۲ ساعت. بعد از ۵ تلاش، `failed` می‌شود.
- اگر سرویس پوش پاسخ `404` یا `410` بدهد، job فوراً `failed` می‌شود و اشتراک پاک می‌شود.
- اگر پروسه وسط ارسال از کار بیفتد، job در حالت `processing` می‌ماند و بعد از ۲ دقیقه دوباره `pending` می‌شود.
- jobهای `sent` و `failed` بعد از ۳ روز پاک می‌شوند.

نکته: دو پروسهٔ هم‌زمان (مثل دو پورت روی یک دیتابیس) هر دو worker دارند. هر job با یک `updateMany` قفل می‌شود تا دوبار فرستاده نشود.

## ۶. بررسی سریع پس از استقرار

```bash
curl -s https://<domain>/api/push/public-key   # باید key غیرخالی بدهد
curl -sI https://<domain>/sw.js                # باید 200 و application/javascript بدهد
```

بعد در مرورگر، صفحهٔ «اعلان‌ها» را باز کنید، «فعال‌سازی» را بزنید و مجوز اعلان را بدهید. یک پست یا درخواست عضویت بسازید تا اعلان بیرون از برنامه بیاید.

برای آزمون سریع بدون ساختن پست، دکمهٔ «ارسال آزمایشی» کنار دکمهٔ پوش را بزنید. این دکمه یک پوش به همهٔ دستگاه‌های همان کاربر می‌فرستد و نتیجه را زیر دکمه نشان می‌دهد.

## ۷. جدول دیتابیس

اشتراک‌ها در جدول `PushSubscription` ذخیره می‌شوند. migration مربوطه:
`packages/core/database/prisma/roshdaneh/migrations/20261210140000_push_subscriptions`.
