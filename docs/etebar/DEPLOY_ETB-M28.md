# درخواست deploy — ETB-M28 پیامک (تنظیمات پنل + ارسال گروهی)

درخواست‌کننده: tech01 (۱۴۰۵/۰۹/۰۵) — می‌خواهد به گروه سهامداران پیامک بفرستد.
شاخه: `etebar/etb-m28-sms` (روی `shared` و `fork`؛ آخرین کامیت کد `18d83c1a`). شرح کامل: `docs/etebar/tasks/etb-m28-sms/`.

## چرا tech01/مدیر خودش deploy نکرد
- deploy فقط از `main` است (HANDOFF_ETB-M27) و این شاخه هنوز PR/ادغام نشده.
- PR با توکن `~/.config/gitea/token` باز نشد: API ی pulls برای این توکن `not found` می‌دهد (مجوز PR ندارد) ⇒ PR دستی از
  `https://paayegah.ir/tech01/atlas-platform/pulls/new/etebar/etb-m28-sms` یا توکن با scope ی pull request.
- مسیر build/deploy (forge، pve1، `sudo -n docker`) از کاربر tech01 در دسترس نیست (بی sudo، نگهبان شبکه).

## گام‌ها پس از ادغام (قالب HANDOFF_ETB-M27 «deploy ی بعدی»)
1. **env تازه در prod (`/opt/atlas-stack/.env`)**: `ETEBAR_SMS_ENC_KEY` — ۳۲ بایت تصادفی base64 (`openssl rand -base64 32`). در گیت/پیام نه.
   چرخاندنش کلید API ذخیره‌شده در پنل را بی‌اثر می‌کند. compose از قبل آن را پاس می‌دهد (کامیت `22496239`).
2. بکاپ DB (مثل etbm27) ⇒ build از sha ی main ⇒ tag ی rollback ⇒ `compose up -d etebar`.
3. migration: `20261125120000_add_sms_settings_campaigns` (idempotent؛ ۳ جدول + ۲ enum + `Personnel.smsOptOut`). `migrate deploy` باید ۱ pending نشان دهد.
4. تست دود: مانند etbm27 + `/dashboard/sms` برای PERSONNEL ⇒ redirect، و ورود OTP (سازگاری env).
5. ⚠️ `ETEBAR_SMS_DEV_MODE` در prod باید false/خالی باشد — اما **قبل از اولین ارسال واقعی**، tech01 در پنل یک ارسال آزمایشی روی شماره‌ی خودش و یک کمپین `dryRun` می‌زند.

## پس از deploy (کار tech01 در پنل)
تنظیمات › پیامک: provider `sms-ir`، کلید API، شماره‌ی خط، شناسه‌ی قالب تأییدشده‌ی `CAMPAIGN_GENERIC` (متغیر `NAME`) ⇒ ارسال آزمایشی ⇒
پیامک › کمپین جدید › گروه «سهامداران تأییدشده» ⇒ dryRun ⇒ ارسال واقعی (۰۸–۲۱ تهران، سقف ۲۰۰۰، تأیید تایپی بالای ۱۰۰).

## باز/ریسک
- ردیف ۵ تست مرورگر (شمارنده) پس از رفع `18d83c1a` در مرورگر دوباره اجرا نشده.
- کامیت `542e5bf1` (حذف symlink ی `apps/etebar/public/fonts/fonts`) خارج از دامنه است؛ در صورت مخالفت revert.
