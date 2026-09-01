# پلن — مدیریت سخت‌سازی/امنیت/sync سرور از داخل پنل

> این یک **پلن** است، نه چیزی که پیاده شده باشد. هدف: کارهایی که الان فقط با یک اسکریپت پایتون روی خود سرور (`/www/scripts/nightly_wp_hardening.py` + `wp-cron-runner.sh`، هر شب ۴:۳۰ با کرون) و SSH دستی انجام می‌شن، از داخل Aatilis Panel هم **قابل مشاهده، قابل گزارش‌گیری، و قابل اجرای دستی** باشن — بدون این‌که منطق اثبات‌شده‌ی خود اسکریپت را دور بریزیم.

**منشأ:** این پلن از یک incident واقعی امنیتی روی سرور `mail.aatilis.ir` (مستند در مخزن `aatilis_ops`: `اسناد/فنی/مدیریت سرور/1405-05-29 حادثه‌ی امنیتی چندسایته + وضعیت هاب themefour.md`) بیرون اومد — چند سایت وردپرسی هک شده بودن، یک هاب مرکزی پلاگین (`updates.uzify.ir`) ساخته شد، و یک اسکریپت شبانه برای سخت‌سازی/sync/auto-update نوشته شد. همه‌ی این کارها الان فقط با SSH دستی قابل دیدن و کنترلن — سعید باید هر بار وارد سرور بشه تا وضعیت رو ببینه.

## چرا در پنل، نه فقط در اسکریپت

- پنل (`apps/aatilis-panel`) از قبل دقیقاً همین الگو رو برای عملیات مشابه پیاده کرده: `lib/site-provision.ts` و `services/backup-service.ts` هر دو از طریق SSH روی سرور aaPanel دستور اجرا می‌کنن و نتیجه رو در دیتابیس ثبت می‌کنن. این فیچر همون الگو رو برای «سخت‌سازی/امنیت» تکرار می‌کنه، نه یک معماری جدید.
- الان تنها راه دیدن وضعیت («کدوم سایت آپدیت شده؟ کدوم قرنطینه شد؟») خوندن لاگ متنی روی سرور با SSHه. این برای یک نفر (سعید) در طول زمان مقیاس‌پذیر نیست، مخصوصاً وقتی تعداد سرور/سایت بیشتر بشه (اطلس، آوین، مشتری‌های جدید).

## معماری پیشنهادی — اسکریپت رو حذف نکن، پنل رو روش سوار کن

**تصمیم کلیدی:** منطق واقعی هرکاری (idempotency، health-check، rollback خودکار) همون‌جایی می‌مونه که الان هست — در `nightly_wp_hardening.py` روی خود سرور، چون این کد امشب واقعاً امتحانش پس داده (یک بار روی ۴۱ سایت واقعی اجرا شد و ۲ مورد خرابی رو خودش تشخیص و rollback کرد). پنل **دوباره‌نویسیش نمی‌کنه** — بهش سه تا قابلیت اضافه می‌کنه:

1. **گزارش‌گیری (Read):** اسکریپت روی سرور، علاوه‌بر لاگ متنی فعلی، یک فایل JSON خلاصه هم بنویسه (`/www/scripts/hardening-status.json`) — آخرین اجرا، به‌ازای هر سایت چه چیزی sync/تغییر/rollback شد. پنل این فایل رو دوره‌ای (یا موقع باز شدن صفحه) با SSH/SFTP می‌خونه و در UI نشون می‌ده.
2. **اجرای دستی (Trigger):** پنل بتونه از طریق SSH همون اسکریپت رو (کامل، یا فقط برای یک سایت با فلگ `--site=<domain>` که باید بهش اضافه بشه) صدا بزنه — دقیقاً مثل این‌که الان از ترمینال زده می‌شه، فقط از پشت یک دکمه.
3. **سوییچ فوری (بدون منتظر کرون):** برای مواردی که نمی‌تونن تا ۴:۳۰ صبح صبر کنن (مهم‌ترینش: حالت قطعی اینترنت/تحریم)، پنل مستقیماً یک دستور `wp config set` رو از طریق SSH روی سایت هدف اجرا می‌کنه، بدون واسطه‌ی اسکریپت شبانه.

```
پنل (Next.js API route)
   │  SSH (همون الگوی lib/ssh-client.ts که site-provision.ts/backup-service.ts استفاده می‌کنن)
   ▼
سرور aaPanel
   ├─ python3 nightly_wp_hardening.py [--site=x]   ← اجرای دستی کامل/تک‌سایت
   ├─ cat hardening-status.json                     ← خوندن وضعیت برای گزارش
   └─ wp config set AATILIS_OUTAGE_MODE ... --path=  ← سوییچ فوری تک‌فرمان
```

## کارهایی که باید در `nightly_wp_hardening.py` (سمت سرور، مخزن `aatilis_ops`) اضافه بشه

این بخش پیش‌نیاز فیچر پنله، نه خود فیچر — بدون این دو تغییر کوچیک، پنل چیزی برای خوندن/صدازدن نداره:

- [ ] بعد از هر اجرای کامل، یک فایل `/www/scripts/hardening-status.json` بنویسه با ساختار:
  ```json
  {
    "lastRunAt": "2026-08-22T01:00:00+03:30",
    "trigger": "cron | manual",
    "sites": {
      "nadimo.ir": {
        "coreAutoUpdate": "minor",
        "disableWpCron": true,
        "objectCache": "redis:db42",
        "wordfence": "9.0.0",
        "synced": [{"kind": "plugin", "slug": "elementor", "from": "4.1.4", "to": "4.2.3"}],
        "rolledBack": [],
        "outageMode": false,
        "warnings": []
      }
    }
  }
  ```
- [ ] یک آرگومان `--site=<domain>` قبول کنه تا فقط یک سایت پردازش بشه (برای دکمه‌ی «اجرای دستی» تک‌سایت در پنل — بدون این، هر تریگر دستی یعنی صبر برای کل ۴۱ سایت).
- [ ] یک ساب‌کامند سبک برای toggle فوری، مثلاً `nightly_wp_hardening.py --outage-mode=on --site=nadimo.ir` (یا `--site=all`) که مستقیم `wp config set AATILIS_OUTAGE_MODE` رو می‌زنه بدون بقیه‌ی مراحل — پنل این رو صدا می‌زنه، نه اسکریپت کامل رو.

## مدل داده‌ی پیشنهادی (Prisma، `packages/core/database/prisma/aatilis/schema.prisma`)

فیلدهای جدید روی `Site` (بیشترش snapshot از آخرین `hardening-status.json` است، برای query سریع در لیست/جدول بدون SSH هر بار):

```prisma
model Site {
  // ...فیلدهای فعلی...

  disableWpCron       Boolean   @default(false)
  objectCacheEnabled  Boolean   @default(false)
  coreAutoUpdate      String?   // "off" | "minor" | "true"
  outageMode          Boolean   @default(false)   // ← سوییچ اصلی این پلن
  wordfenceVersion    String?
  lastHardeningRunAt  DateTime?
}
```

مدل جدید برای تاریخچه (نه فقط آخرین وضعیت — گزارش‌گیری واقعی یعنی بشه گفت «هفته‌ی پیش چی sync شد»):

```prisma
model HardeningRun {
  id          String   @id @default(cuid())
  serverId    String
  server      Server   @relation(fields: [serverId], references: [id], onDelete: Cascade)
  trigger     String   // "cron" | "manual"
  triggeredBy String?  // userId اگر manual بود
  startedAt   DateTime
  finishedAt  DateTime?
  raw         Json     // کل محتوای hardening-status.json همون اجرا، برای جزئیات کامل
  createdAt   DateTime @default(now())

  @@map("hardening_runs")
}
```

`outageMode` روی سطح `Server` هم به‌عنوان «مقدار پیش‌فرض/global» لازمه (چون «ملی‌شدن اینترنت» یک وضعیت کشوریه، نه مخصوص یک سایت):

```prisma
model Server {
  // ...فیلدهای فعلی...
  outageModeDefault Boolean @default(false) // سوییچ global برای همه‌ی سایت‌های این سرور
}
```

## سرویس و API جدید

مطابق الگوی `services/backup-service.ts`:

- **`services/hardening-service.ts`**
  - `getHardeningStatus(serverId)` → SSH `cat hardening-status.json`، پارس، برگردوندن + آپدیت فیلدهای snapshot روی `Site`ها + ثبت یک `HardeningRun` جدید.
  - `runHardening(serverId, { site？: string })` → SSH اجرای اسکریپت (کامل یا تک‌سایت)، صبر برای نتیجه، ثبت `HardeningRun` با `trigger: "manual"`.
  - `setOutageMode(siteId | serverId, enabled: boolean)` → SSH دستور فوری `wp config set`، آپدیت فیلد `outageMode`/`outageModeDefault`.

- **API routes:**
  - `GET /api/servers/[id]/hardening` — آخرین وضعیت + تاریخچه‌ی صفحه‌بندی‌شده‌ی `HardeningRun`
  - `POST /api/servers/[id]/hardening/run` — اجرای دستی کامل (adminOnly)
  - `POST /api/sites/[id]/hardening/run` — اجرای دستی تک‌سایت (adminOnly)
  - `POST /api/sites/[id]/outage-mode` — `{ enabled: boolean }`، سوییچ فوری تک‌سایت
  - `POST /api/servers/[id]/outage-mode` — `{ enabled: boolean }`، سوییچ فوری همه‌ی سایت‌های سرور (همونی که کاربرد اصلی رو داره — قطعی اینترنت مال یک سایت نیست)

همه‌ی route های نوشتن (`run`, `outage-mode`) باید `adminOnly` باشن — این عملیات روی زیرساخت پروداکشن اثر می‌ذاره، نه چیزی که کاربر عادی سایت باید ببینه.

## UI — کجای پنل

یک تب/بخش جدید در صفحه‌ی جزئیات سرور (یا اگر صفحه‌ی «سرورها» هنوز مستقل نیست، بخشی از `dashboard/sites` در سطح ادمین): **«سخت‌سازی و امنیت»**.

عناصر:
1. **کارت وضعیت کلی سرور:** آخرین اجرا کی بود، از کرون یا دستی، چند سایت sync شدن، چند rollback خودکار اتفاق افتاد.
2. **سوییچ بزرگ «حالت قطعی اینترنت»** — روشن/خاموش، با یک متن توضیح کوتاه («دامنه‌های wp.com/wordpress.com رو برای همه‌ی سایت‌ها بلاک می‌کنه و آستانه‌ی timeout رو کاهش می‌ده — فقط وقتی اینترنت واقعاً کند/فیلتر شده روشنش کن»). هم global (همه‌ی سایت‌های سرور) هم override تک‌سایت.
3. **جدول سایت‌ها** با ستون‌های: DISABLE_WP_CRON ✅/❌، Object Cache ✅/❌، Wordfence (نسخه)، auto-update (minor/off)، آخرین sync، دکمه‌ی «اجرای دستی همین سایت».
4. **دکمه‌ی «اجرای کامل الان»** (به‌جای صبر تا ۴:۳۰) — با تأییدیه، چون روی همه‌ی سایت‌های سرور اثر می‌ذاره.
5. **تاریخچه/لاگ** (از `HardeningRun`) — قابل expand برای دیدن جزئیات JSON خام هر اجرا (چه چیزی sync شد، چه چیزی rollback شد، هشدارها).

## فازبندی (به‌جای یک‌جا پیاده‌کردن)

| فاز | Scope | چرا اول این |
|---|---|---|
| **فاز ۱** | تغییرات سمت اسکریپت (`hardening-status.json` + `--site=`) + `GET /api/servers/[id]/hardening` (فقط خواندن) + کارت وضعیت در UI | کم‌ریسک‌ترین بخش؛ فوراً به سعید دید می‌ده بدون این‌که هیچ عملیات نوشتنی جدیدی از پنل به سرور اضافه بشه |
| **فاز ۲** | سوییچ «حالت قطعی اینترنت» (global + per-site) — چون صراحتاً بیشترین کاربرد فوری رو داره | این تنها بخشیه که واقعاً نیاز به «همین الان، نه فردا ۴:۳۰» داره |
| **فاز ۳** | دکمه‌ی اجرای دستی (کامل/تک‌سایت) + `HardeningRun` تاریخچه‌ی کامل | نیاز به تست دقیق‌تر timeout (اجرای کامل ~۲۰ دقیقه طول می‌کشه — باید API async باشه، نه synchronous request/response) |

## ریسک‌ها و نکاتی که قبل از پیاده‌سازی باید حل بشن

- **timeout اجرای کامل:** یک اجرای کامل امشب حدود ۲۰ دقیقه طول کشید (۴۱ سایت). یک HTTP request نمی‌تونه ۲۰ دقیقه باز بمونه — فاز ۳ به یک مکانیزم background job نیاز داره (queue همون‌جوری که پکیج `@aatilis/monitoring` قراره داشته باشه، یا حداقل polling status بعد از trigger).
- **دسترسی SSH:** همون کاربر/کلیدی که `site-provision.ts` استفاده می‌کنه باید بتونه `sudo python3 /www/scripts/nightly_wp_hardening.py` رو هم اجرا کنه — باید در sudoers چک بشه.
- **این پلن برای *یک* سرور نوشته شده (`mail.aatilis.ir`).** اگه بعداً سرورهای بیشتری اضافه شدن، `serverId` در همه‌جا از قبل لحاظ شده، ولی مسیر اسکریپت (`/www/scripts/nightly_wp_hardening.py`) باید روی هر سرور جدید هم دیپلوی بشه — این پلن دیپلوی‌کردن رو خودکار نمی‌کنه.
- **عدم هم‌پوشانی با `litespeedCache` فعلی:** `Site.litespeedCache` از قبل در schema هست ولی معلوم نیست منبعش دستیه یا واقعی sync می‌شه؛ قبل از اضافه‌کردن `objectCacheEnabled` باید بررسی بشه این فیلد فعلی دقیقاً چی رو نشون می‌ده تا دوباره‌کاری/تناقض نشه.
