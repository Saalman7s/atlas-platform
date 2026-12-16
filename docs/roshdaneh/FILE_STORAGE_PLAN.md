# طرح ذخیره‌سازی استاندارد فایل‌های رشدانه+

> وضعیت: **پیاده‌سازی‌شده در کد؛ نیازمند تأیید نهایی روی محیط عملیاتی** — ۲۵ آذر ۱۴۰۵ (۲۰۲۶-۱۲-۱۶)
> اولویت: **مانع انتشار عمومی (Release Blocker)** — تا پیکربندی S3 در محیط عملیاتی و آزمون
> سرتاسری مرورگر تأیید نشود، اطلاع‌رسانی عمومی انجام نمی‌شود.

## خلاصهٔ اجرایی

پیش از این، عکس پروفایل، لوگوی باشگاه و مدرک هویتی به‌صورت `Bytes` در PostgreSQL و عکس افراد
میزبان/میزبان در فایل‌سیستم کانتینر ذخیره می‌شدند. اکنون همهٔ فایل‌ها در **Object Storage سازگار با
S3** (bucket خصوصی) ذخیره می‌شوند و PostgreSQL فقط فراداده (`StoredFile`) را نگه می‌دارد.
ستون‌های `Bytes` قدیمی فقط برای خواندن داده‌های مهاجرت‌نشده باقی مانده‌اند و در کوئری‌های
`lib/db.ts` و `bonyad/lib/db.ts` با `omit` حذف شده‌اند؛ کد جدید هیچ فایلی در DB نمی‌نویسد.

## تصمیم‌های نهایی (پاسخ به سؤال‌های باز طرح)

1. **زیرساخت:** S3 سازگار (`@atlas/s3` روی MinIO خودی یا S3 ابری). bucket باید پیش‌ساخته و
   **خصوصی** باشد؛ سرویس با `bucketProvisioned: true` هرگز خودش bucket نمی‌سازد و bucket عمومی
   نمی‌سازد. انتخاب provider نهایی و credential فقط از env می‌آید.
2. **فراداده در DB:** مدل `StoredFile` در دیتابیس رشدانه (`roshdaneh`): `id` (UUID)،
   `purpose`، `subjectId`، `scopeId`، `bucket`، `objectKey`، `mime`، `size`، `sha256`،
   `createdAt`، `deletedAt`. در مدل‌های دامنه فقط `*FileId` (UUID) نگه داشته می‌شود:
   `User.avatarFileId`، `Club.logoFileId`، `RegistrationApplication.identityDocumentFileId`
   (بنیاد) و `PaymentTransaction.receiptFileId` (بنیاد). فیش پرداخت در DB ذخیره **نمی‌شود**.
3. **خصوصی یا عمومی:** bucket خصوصی است و همهٔ فایل‌ها فقط از مسیرهای دامنه‌ای برنامه با
   احراز هویت سرو می‌شوند. «آی‌دی فایل» قابلیت دسترسی نیست؛ هر مسیر **ارجاع زندهٔ دامنه** و
   **مخاطب مجاز** را دوباره بررسی می‌کند:
   - آواتار: `/api/profile/[userId]/avatar` (عضویت فعال در سازمان)؛
   - لوگو: `/api/clubs/[id]/logo` و `/api/files/[fileId]` (دسترسی مشاهدهٔ باشگاه)؛
   - مدرک هویتی: `/api/registration/[applicationId]/document` و `/api/files/[fileId]`
     (فقط بازبین مجاز همان سازمان، `Content-Disposition: attachment`)؛
   - عکس میزبان/میزبان: مسیرهای reception/public موجود با بررسی tenant و ماژول؛
   - فیش پرداخت: `/api/itekaf/payments/[paymentId]/receipt` و alias مدیر
     `/api/itekaf/manage/payments/[paymentId]/receipt` (صاحب تراکنش یا مدیر مجموعهٔ همان سازمان).
4. **کش:** پاسخ‌ها `Cache-Control: private, no-store, max-age=0` با `X-Content-Type-Options:
   nosniff` و `Content-Security-Policy: default-src 'none'; sandbox` دارند. به‌دلیل بررسی
   زندهٔ مجوز و لغو دسترسی، کش طولانی عمومی/CDN در این مرحله انتخاب نشد؛ کاهش حجم با بهینه‌سازی
   تصویر انجام می‌شود. در آینده می‌توان برای دارایی‌های عمومی نسخه‌دار، URL امضاشده/CDN افزود.
5. **اعتبارسنجی:** سقف ۵MB برای تصاویر و فیش، ۶۰۰KB برای لوگو؛ بررسی magic bytes (نه فقط
   `Content-Type`/پسوند)؛ رمزگشایی با `sharp` و سقف ۳۲ میلیون پیکسل؛ آواتار/لوگو با
   `rotate().resize(512,512,{fit:'inside'})` به WebP کیفیت ۸۴ تبدیل می‌شوند؛ عکس میزبان فقط
   JPEG است؛ فیش JPEG/PNG/WebP/PDF است و بدون تغییر (حفظ کیفیت مدرک) ذخیره می‌شود؛ نام فایل
   پاک‌سازی می‌شود.
6. **یکپارچگی و خطا:** قبل از ذخیره `sha256` محاسبه و در DB ثبت می‌شود؛ هنگام خواندن اندازه و
   `sha256` دوباره بررسی می‌شود. خطای S3/اعتبارنامه به `503` با پیام روشن و لاگ بدون دادهٔ
   حساس نگاشت می‌شود. اعتبارنامهٔ پیش‌فرض `minioadmin` رد می‌شود.
7. **چرخهٔ عمر:** جایگزینی فایل، فایل قبلی را `deletedAt` می‌کند (`retire`) تا ارجاع‌های زنده
   دیگر آن را سرو نکنند؛ پاک‌سازی فیزیکی اشیای حذف‌شده و کهنه‌سازی (lifecycle/retention) کار
   دوره‌ای آینده است. برای فیش‌های ردشده و پرونده‌های بسته، سیاست نگه‌داری باید طبق الزامات
   مالی/حقوقی تعیین شود؛ در این مرحله هیچ فیشی خودکار حذف نمی‌شود.
8. **مهاجرت داده:** اسکریپت `apps/roshdaneh/scripts/migrate-files-to-storage.mjs` برای
   `avatarData`، `identityDocument`، `logoData`/`logoUrl: data:`، عکس‌های محلی hosting و
   mizban (اختیاری با `MIZBAN_DATABASE_URL`). پیش‌فرض **dry-run** است؛ با `--apply` هر رکورد
   را در S3 کپی، `StoredFile` را ثبت، ارجاع جدید را می‌نویسد و سپس ستون `Bytes` را خالی
   می‌کند. اجرای دوباره idempotent است؛ فایل‌های محلی قدیمی حذف نمی‌شوند و پس از تأیید
   می‌توانند دستی پاک شوند. داده‌های `Bytes` موجود در DB‌های محلی در زمان بررسی: صفر.
9. **پیکربندی محیطی:** `S3_ENDPOINT`، `S3_PORT`، `S3_USE_SSL` (`false` فقط توسعهٔ محلی)،
   `S3_ACCESS_KEY`، `S3_SECRET_KEY`، `S3_REGION` (پیش‌فرض `us-east-1`)،
   `ROSHDANEH_S3_BUCKET`. `BONYAD_HOSTING_UPLOAD_DIR` و `MIZBAN_UPLOAD_DIR` فقط برای خواندن
   فایل‌های محلی قدیمی (fallback) استفاده می‌شوند.

## معماری پیاده‌سازی‌شده

- `packages/core/s3/src/index.ts`: گزینهٔ `bucketProvisioned` (عدم ساخت خودکار bucket).
- `packages/core/database/prisma/roshdaneh/schema.prisma`: مدل `StoredFile` + مایگریشن
  `20261216032500_private_files` و `20261216040000_receipt_file_purpose`.
- `packages/core/database/prisma/bonyad-roshd/schema.prisma`: `avatarFileId`،
  `identityDocumentFileId`، `logoFileId` + مایگریشن‌های متناظر.
- `apps/roshdaneh/lib/storage/{images,index,domain,photos}.ts`: اعتبارسنجی/بهینه‌سازی،
  ذخیره/خواندن/بازنشانی، اتصال دامنه‌ای و fallback قدیمی.
- `apps/roshdaneh/app/api/files/[fileId]/route.ts`: سرویس‌دهی امن با بررسی مرجع زنده و مخاطب.
- مسیرهای avatar/register/logo/registration document/hosting/mizban به storage منتقل شدند و
  `lib/upload.ts` و `bonyad/lib/hosting/upload.ts` حذف شدند.
- مسیرهای پرداخت کارت‌به‌کارت فیش را با `purpose: 'receipt'` در همان bucket خصوصی ذخیره
  می‌کنند (جزئیات در `registration/CARD_TO_CARD_PAYMENT_PLAN.md`).

## چک‌لیست

- [x] ماژول مشترک ذخیره‌سازی و bucket خصوصی با `bucketProvisioned`.
- [x] جداسازی فایل خصوصی/عمومی و بررسی مرجع زندهٔ دامنه + مخاطب.
- [x] انتقال آواتار، لوگو، مدرک هویتی و عکس‌های hosting/mizban به storage.
- [x] بهینه‌سازی آواتار/لوگو به WebP 512 و اعتبارسنجی magic bytes/سقف حجم.
- [x] حذف کد نوشتن روی فایل‌سیستم؛ ستون‌های `Bytes` فقط خواندنی/fallback.
- [x] فیش پرداخت خصوصی در S3 و سرویس‌دهی فقط برای صاحب/مدیر سازمان.
- [x] اسکریپت مهاجرت dry-run/idempotent و آزمون عملی روی دادهٔ ساختگی.
- [x] آزمون integration: آپلود/ریزسایز/یکپارچگی، نوع/حجم نامعتبر، binding فیش PDF، خطای S3،
      دسترسی فیش خصوصی.
- [x] typecheck و ESLint فایل‌های تغییریافته بدون خطا.
- [ ] پیکربندی S3 عملیاتی + backup bucket و اجرای `migrate deploy` روی هر دو DB و
      `migrate-files-to-storage.mjs --apply` روی دادهٔ واقعی (نیازمند دسترسی عملیاتی/تأیید سلمان).
- [x] آزمون مرورگر دسکتاپ/موبایل روی محیط آزمایشی محلی (خروجی standalone، Chromium، ۳۶/۳۶ PASS؛ جزئیات در `docs/ENGINEERING_PROGRESS.md`).
- [ ] آزمون مرورگر روی محیط staging/عملیاتی.
- [ ] سیاست پاک‌سازی اشیای `deletedAt` و چرخهٔ عمر فیش‌ها (کار آینده).

## نتایج اندازه‌گیری (آزمایشگاه محلی؛ MinIO/Postgres روی loopback)

تصویر ساختگی ۱۶۰۰×۱۲۰۰ JPEG (کیفیت ۹۰) با همان تنظیمات `validateImage` پردازش شد:

| نمونه | ورودی | خروجی WebP 512×384 | کاهش | زمان پردازش |
|---|---|---|---|---|
| بافت گرادیانی | ۶۳۷٬۷۷۶ بایت | ۵٬۶۳۸ بایت | ۹۹٫۱٪ | ۳۳٫۲ms |
| بافت نویزی | ۱٬۵۸۲٬۶۳۲ بایت | ۸۳٬۲۹۰ بایت | ۹۴٫۷٪ | ۵۴٫۶ms |

مقایسهٔ رفت‌وبرگشت یک شیء ۶۳۷KB در ۱۲ اجرا (میانه، پس از دو اجرای گرم‌کردن):

| عملیات | میانه |
|---|---|
| نوشتن bytea در PostgreSQL | ۱۲٫۱۵ms |
| خواندن bytea در PostgreSQL | ۸٫۵۰ms |
| آپلود شیء به MinIO | ۲۴٫۹۷ms |
| دریافت شیء از MinIO | ۴٫۵۹ms |

تفسیر: انتقال بایت از DB به object storage، بار خواندن/نوشتن DB و حجم dump/backup را حذف
می‌کند و بهینه‌سازی تصویر حجم ارسالی را حدود ۹۵–۹۹٪ در این نمونه‌ها کم می‌کند. آپلود به
MinIO در این آزمایش کندتر از نوشتن DB بود؛ این عدد معیار ظرفیت تولید نیست و شبکهٔ واقعی باید
سنجیده شود. هیچ ادعای بهبود سرعت end-to-end فراتر از این اعداد نیست.

## آزمون‌های اجراشده

- `lib/storage/storage.integration.test.ts` — ۵ آزمون PASS (آواتار WebP ≤512 و کش/هدرها،
  حذف دسترسی پس از retire، نوع/حجم نامعتبر، سقف لوگو، فیش PDF خصوصی و binding، خطای S3).
- `lib/card-to-card.integration.test.ts` — ۶ آزمون PASS (شامل محافظت endpoint فیش).
- `lib/payment-reconciliation.test.ts` — ۶ آزمون PASS (شامل نادیده‌گرفتن بازگشت کارت‌به‌کارت).
- `lib/payment-reservation.integration.test.ts` — ۱ آزمون PASS.
- `tsc --noEmit --incremental false` — PASS؛ ESLint فایل‌های مرتبط — PASS.
- `next build` تولیدی اپ رشدانه — PASS (همهٔ مسیرهای جدید در خروجی build دیده شدند).
- آزمون مرورگر دسکتاپ/موبایل روی محیط آزمایشی محلی — PASS (۳۶/۳۶): ثبت سطح ۲ و مدرک هویتی، تأیید مدیر با احراز مجدد، کارت‌به‌کارت، فیش خصوصی، رد/ارسال مجدد/تأیید، تکمیل و صفحهٔ پرداخت. درخواست ناشناس فیش ۴۰۱ و درخواست مالک/مدیر ۲۰۰ با `no-store` پاسخ داد. نمایش موبایل جدول پرداخت به کارت‌های خوانا اصلاح شد. آزمون روی `services` و S3 عملیاتی همچنان UNVERIFIED/نیازمند دسترسی سلمان است.

## ارجاع‌ها

- `apps/roshdaneh/lib/storage/{images,index,domain,photos}.ts`
- `apps/roshdaneh/app/api/files/[fileId]/route.ts`
- `apps/roshdaneh/scripts/migrate-files-to-storage.mjs`
- `packages/core/s3/src/index.ts`
- `packages/core/database/prisma/roshdaneh/schema.prisma` (`StoredFile`)
- `packages/core/database/prisma/bonyad-roshd/schema.prisma` (`*FileId` fields)

## Verified migration procedure — 2026-12-16

Run from the app directory with explicit database URLs and the private S3 environment described in DEPLOYMENT.md. Supply MIZBAN_DATABASE_URL only for an approved legacy database. Mount legacy photo directories read-only. Use an isolated restore first. Never point a test at production.

1. Capture coordinated database, volume and object backups. Freeze legacy writers during the final pass. Run `node scripts/migrate-files-to-storage.mjs` without flags. It validates actual image contents and paths in batches of four and writes nothing. Resolve every failure or skip.
2. With write approval, run `node scripts/migrate-files-to-storage.mjs --apply`. Each object must match the source byte count and SHA-256 after download before publication. Conditional updates guard against changed source rows. Keep source backups including old URLs. Legacy binary columns and local files remain in place for rollback.
3. Compare verified counts, bytes, active registry references and domain responses. Repeat the dry run to confirm no remaining candidates. An interrupted run may leave unreferenced objects. Reconcile these against the registry and live references before any cleanup. Never delete an object solely because an upload timed out.
4. Restore to a separate environment and compare each object with the restored registry. Test both permitted and forbidden reads. Keep the public announcement blocked until actual staging and independent backup checks pass.
