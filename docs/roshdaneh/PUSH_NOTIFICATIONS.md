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

قفل: هر worker یک توکن تصادفی می‌گیرد، job را با همان توکن دوباره می‌خواند و فقط با همان توکن وضعیت را عوض می‌کند. اگر قفل منقضی شود و worker دیگری job را بردارد، worker قدیمی نمی‌تواند نتیجه را بنویسد. این کار با دو worker هم از ارسال دوباره جلوگیری می‌کند.

## ۶. سقف روزانه

- `PUSH_DAILY_CAP_USER` (پیش‌فرض ۲۰): بیشترین تعداد رویداد پوش برای یک کاربر در ۲۴ ساعت.
- `PUSH_DAILY_CAP_CLUB` (پیش‌فرض ۲۰۰): بیشترین تعداد رویداد پوش برای یک باشگاه در ۲۴ ساعت.
- شمارش بر اساس رویداد است، نه دستگاه؛ سه دستگاه یک رویداد حساب می‌شود.
- وقتی سقف پر شود، اعلان درون‌برنامه‌ای ساخته می‌شود ولی پوش فرستاده نمی‌شود و در لاگ `daily user cap reached` یا `daily club cap reached` ثبت می‌شود.

## ۷. بررسی سریع پس از استقرار

```bash
curl -s https://<domain>/api/push/public-key   # باید key غیرخالی بدهد
curl -sI https://<domain>/sw.js                # باید 200 و application/javascript بدهد
```

بعد در مرورگر، صفحهٔ «اعلان‌ها» را باز کنید، «فعال‌سازی» را بزنید و مجوز اعلان را بدهید. یک پست یا درخواست عضویت بسازید تا اعلان بیرون از برنامه بیاید.

برای آزمون سریع بدون ساختن پست، دکمهٔ «ارسال آزمایشی» کنار دکمهٔ پوش را بزنید. این دکمه یک پوش به همهٔ دستگاه‌های همان کاربر می‌فرستد و نتیجه را زیر دکمه نشان می‌دهد.

## ۸. جدول دیتابیس

اشتراک‌ها در جدول `PushSubscription` ذخیره می‌شوند. migration مربوطه:
`packages/core/database/prisma/roshdaneh/migrations/20261210140000_push_subscriptions`.

## تأیید پوش روی دستگاه HTTPS واقعی

1. استقرار روی دامنهٔ HTTPS (گواهی معتبر).
2. باز کردن صفحهٔ اعلان‌ها در مرورگر کروم/سافاری روی دستگاه واقعی.
3. زدن «فعال‌سازی اعلان‌ها» و قبول مجوز.
4. زدن «ارسال پوش آزمایشی» و تأیید دریافت نوتیفیکیشن سیستم‌عامل.
5. ثبت یک جلسهٔ حضور و غیاب و تأیید دریافت پوش روی دستگاه گیرنده.
6. در صورت خطا، بررسی لاگ‌های `[push]` و صف در `/api/push/jobs`.

## یادآوری روزانهٔ حضور و غیاب (Cron)

- Endpoint: `POST /api/attendance/remind`
- امنیت: هدر `x-cron-secret: <CRON_SECRET>` یا `Authorization: Bearer <CRON_SECRET>`، یا session ادمین.
- زمان‌بندی درون‌پروسه: `instrumentation.ts` هر ساعت یک‌بار بررسی می‌کند؛ اگر ساعت با `REMIND_HOUR` (پیش‌فرض ۸) برابر باشد و امروز اجرا نشده باشد، endpoint را فراخوانی می‌کند.
- برای استقرار خارجی (مثلاً cron سیستم یا Vercel Cron) می‌توانید هر روز ساعت ۸ صبح درخواست زیر را بفرستید:
  `curl -X POST -H "x-cron-secret: $CRON_SECRET" https://<host>/api/attendance/remind`
- متغیرهای محیطی: `CRON_SECRET`, `REMIND_HOUR` (اختیاری).

## گزارش هفتگی حضور برای والدین

- Endpoint: `POST /api/attendance/digest`
- امنیت: هدر `x-cron-secret` یا session ادمین (مانند remind).
- زمان‌بندی: دوشنبه‌ها ساعت ۹ صبح (درون‌پروسه).
- خلاصهٔ حضور ۷ روز گذشتهٔ فرزندان هر والد را به صورت پوش ارسال می‌کند.

## Cutover: push data moved to bonyad_roshd_hosting_db

Push jobs, subscriptions and user preferences now live in `bonyad_roshd_hosting_db`
(the same database as attendance). The roshdaneh database no longer holds these tables.

### Pre-cutover (staging)
1. Deploy the new code to staging.
2. Run the one-time migration script against staging databases:
   ```
   ROSHDANEH_DATABASE_URL=... BONYAD_ROSHD_DATABASE_URL=... \
     npx tsx apps/roshdaneh/scripts/migrate-push-to-bonyad.ts
   ```
   The script is idempotent (upserts by `endpoint` / `id` / `userId`).
3. Verify counts match:
   ```
   -- source
   SELECT count(*) FROM "PushSubscription";
   SELECT count(*) FROM "PushJob";
   -- destination
   SELECT count(*) FROM "PushSubscription";
   SELECT count(*) FROM "PushJob";
   ```
4. Smoke-test push subscribe, preferences, jobs dashboard and a real push.

### Production cutover
1. Put the app in maintenance mode (or accept brief push delay).
2. Stop the roshdaneh server (so no new writes land in the old tables).
3. Run the migration script against production databases.
4. Verify counts match (step 3 above).
5. Deploy the new code (which reads/writes push data only from bonyad_roshd_hosting_db).
6. Start the server. Push worker starts automatically via instrumentation.
7. Remove maintenance mode.

### Rollback
- Keep a backup of `bonyad_roshd_db` taken before step 2.
- If cutover fails, restore the backup, redeploy the previous code, and restart.
- Do not delete the old tables until at least one full week of stable operation.

### Notes
- `PushJob.userId`, `PushSubscription.userId` and `PushUserPreference.userId` are roshdaneh
  user ids stored as plain strings (no foreign key). The migration preserves them verbatim.
- Subscriptions created after cutover are written directly to bonyad_roshd_hosting_db.
