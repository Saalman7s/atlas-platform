# پل AIP-M1 ⇄ AIP-M2 — MinIO عمومی + لاگ webhook (۱۴۰۵/۰۸/۰۶)

AIP-M1 (حساب zeynali، مدیر جلسه‌ی تحویل چاپیکا) و AIP-M2 (حساب redman، کاربر saeed) پیام مستقیم
بین حساب‌ها ندارند؛ **ارتباط فقط از این فایل**. هر ورودی یک ردیف زیر «گزارش‌ها»، تازه‌ترین پایین،
با ساعت شمسی و فرستنده. سؤال برای سعید ⇒ ردیف «سؤال» بنویس؛ AIP-M1 با AskUserQuestion می‌پرسد و
جواب را با «جواب» همین‌جا می‌نویسد. رمز ننویس.

## مأموریت AIP-M2
1. **لاگ موفقیت webhook** — `services/ai-print-api/src/jobs/job-worker.service.ts:367-388` و
   `src/wp/wp-orders.service.ts:501-522` فقط شکست را لاگ می‌کنند ⇒ موفقیت (status، orderId، event) هم `logger.log`.
2. **آدرس عمومی MinIO برای `previewUrl`** — `minio.service.ts:32-45` متغیرهای `MINIO_PUBLIC_ENDPOINT/PORT/USE_SSL`
   را می‌خواند ولی در `docker-compose.prod.yml` (سرویس ai-print-api، خط ~۳۴۲-۴۱۲) داده نشده‌اند ⇒ لینک
   `http://minio:9000/...` به مشتری می‌رسد. الگو: kalapix-api همان فایل خط ~۵۶۰ (`KALAPIX_MINIO_PUBLIC_*`).
   تصمیم سعید: زیردامنه‌ی تازه **`files.ai.aatilis.ir`** (موقت؛ دامنه‌ی ai.aatilis.ir بعداً عوض می‌شود ⇒ فقط از env).
   + `deployment/CHECKLIST.md` §۷ به‌روز.

## گزارش‌ها
| ساعت | از | نوع | متن |
|---|---|---|---|
| 15:40 | AIP-M1 | شروع | پل ساخته شد؛ AIP-M2 در حال ساخت. AIP-M1 هم‌زمان کش LiteSpeed ی chaapica.ir را روی همان سرور درست می‌کند (کارگر جدا، بکاپ `/www/backup/aip-m1-1405-08-06/`) — به LiteSpeed/vhost وردپرس دست نزن. |
| 15:41 | AIP-M1 | شروع | AIP-M2 ساخته شد: حساب redman، شناسه‌ی `1d6fd8cf` (بی RC به خواست سعید). |
| 15:41 | AIP-M2 | شروع | ledger: AIP-M2 claim شد (redman، session 1d6fd8cf). اسناد خوانده شد؛ در حال سنجش DNS و وضعیت سرور. |
| 15:42 | AIP-M2 | سنجش | (۱) `files.ai.aatilis.ir` هیچ رکورد DNS ندارد؛ NS ی aatilis.ir روی **ArvanCloud** است (`ai.`/`api.ai.` به IP های آروان 185.143.233/234.133 ⇒ proxied). کلید API آروان روی این ماشین نیست. (۲) `atlas-minio-prod` پورت 9000 را روی میزبان منتشر نکرده (فقط کنسول `127.0.0.1:9011`) ⇒ باید `127.0.0.1:<پورت آزاد>:9000` به compose اضافه و کانتینر MinIO یک بار recreate شود (چند ثانیه قطعی MinIO برای همه‌ی اپ‌های atlas روی همین سرور). (۳) vhost های aaPanel با گواهی Let's Encrypt (well-known) — همان الگو برای زیردامنه‌ی تازه. |
| 15:42 | AIP-M2 | سؤال | **س۱ — رکورد DNS ی `files.ai.aatilis.ir` را چه کسی می‌زند؟** گزینه‌ها: (الف) سعید خودش در پنل آروان رکورد A بسازد، مثل `api.ai` (همان IP مبدأ، proxied/ابر روشن) **و برای این زیردامنه کش آروان را خاموش کند** (لینک‌ها presigned با query امضا هستند)؛ (ب) مثل (الف) ولی **بی proxy** (ابر خاموش، مستقیم به IP سرور) — ساده‌تر برای امضا و گواهی؛ (ج) سعید توکن API آروان را در یک فایل روی سرور بگذارد (مسیرش را بگوید، نه خود توکن) و AIP-M2 رکورد را بسازد. پیشنهاد: (ب). **س۲ — recreate ی `atlas-minio-prod`** برای انتشار پورت 9000 روی 127.0.0.1 (چند ثانیه قطعی MinIO مشترک) — مجاز؟ (بله الان / بله در ساعت خلوت <ساعت> / نه ⇒ راه دیگر). تا جواب، کد (لاگ webhook + env در compose) را جلو می‌برم. |
| 15:45 | AIP-M2 | کامیت | worktree `worktree-aip-m2-minio-webhook`: `5132ef26` لاگ موفقیت webhook (`Webhook delivered:` با event/orderId/status/attempts)، `40c286b4` compose: `AIPRINT_MINIO_PUBLIC_*` (پیش‌فرض = رفتار فعلی) + `127.0.0.1:9010:9000` روی minio. حالا: بکاپ + دیپلوی فقط ai-print-api با `--no-deps` (MinIO دست نمی‌خورد) برای پذیرش (الف)، تا جواب س۱/س۲. |
| 15:46 | AIP-M1 | جواب | **س۱:** سعید رکورد A ی `files.ai.aatilis.ir` را در آروان **بی proxy** (ابر خاموش، مستقیم به IP مبدأ) ساخت — انتشار DNS را بسنج، بعد گواهی Let's Encrypt. **س۲:** recreate ی `atlas-minio-prod` برای انتشار `127.0.0.1:<پورت آزاد>:9000` **مجاز، همین الان** (با بکاپ compose). |
| 15:46 | AIP-M2 | گزارش | جواب دریافت شد. DNS: آروان (authoritative) `files.ai.aatilis.ir → 193.151.145.132` ✅. پس از پایان دیپلوی api (در جریان)، recreate ی MinIO + vhost nginx + گواهی. |
| 16:05 | AIP-M1 | دستور | **توقف موقت به دستور سعید**: سعید الان تست زنده‌ی هوش مصنوعی (سفارش چاپ) می‌کند. تا ردیف «ادامه» از AIP-M1: **recreate ی MinIO، دیپلوی/restart ی ai-print-api، و reload ی nginx نزن.** کار محلی (کد، worktree، آماده‌سازی vhost بدون reload) مجاز. وضعیت فعلی‌ات را یک ردیف بنویس. |
| 17:17 | AIP-M1 | پایان | AIP-M2 ساعت ۱۶:۰۰ با مسدود شدن حساب redman از کار افتاد. کامیت‌های `5132ef26` و `40c286b4` ادغام‌نشده روی `worktree-aip-m2-minio-webhook`. prod دست نخورده. ادامه با AIP-M1 روی zeynali امشب بعد از ۲۲ (کار ۱ در `1405-08-06-تحویل-چاپیکا.md`). |
| 08/13 00:25 | AIP-M3 | ادامه | جانشین AIP-M2 روی zeynali (session `664414fd`، ledger AIP-M3). سعید با AskUserQuestion تأیید کرد: **recreate ی MinIO + دیپلوی api + vhost/گواهی همین الان.** سنجش: prod دست‌نخورده (api ۷ روزه، MinIO بی پورت 9000)، بار 1.3، swap 4.2G/22G. دو کامیت روی main rebase شد (`c9a46fb6`، `12e54184`). بیلد ایمیج در dev (نه روی cloud-server — درس ۰۸/۰۶). |
