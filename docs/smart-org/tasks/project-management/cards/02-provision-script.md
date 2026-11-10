# کارت ۲ — `scripts/erpnext/provision.mjs` (Custom Field، Role، Activity Type، Webhook)

> SMO-M41 · موج الف · کارگر impl-build · مالک مسیر: `scripts/erpnext/**` (فقط همین) · برنامه: `../PLAN.md` §۲، §۴.۱، §۵

## هدف
اسکریپت Node ی **idempotent** (ESM، بی وابستگی تازه، `fetch` ی Node ≥ 22) که روی یک سایت ERPNext v16 از REST این‌ها را «تضمین» کند:
- **۷ Custom Field** (DocType `Custom Field`، نام = `<dt>-<fieldname>`):
  - Project: `atlas_workspace_id` (Data, in_standard_filter, insert_after `project_name`)
  - Task: `atlas_target_value` (Data، label «عدد هدف»)، `atlas_expected_output` (Small Text، «خروجی مشخص»)،
    `atlas_session_code` (Data، «کد نوبت»، in_standard_filter, insert_after `subject` — شاید از قبل با کارت ۱ ساخته شده؛ «موجود» بشمار)،
    `atlas_unit` (Select، options = ۱۳ مقدار enum `OrgUnit` از `packages/core/database/prisma/smart-org/schema.prisma`، هر کدام یک خط)
  - Timesheet: `atlas_source` (Select `manual\nledger`، default `manual`)
  - User: `atlas_membership_id` (Data, read_only)
- **۵ Activity Type**: «توسعه»، «طراحی»، «پشتیبانی»، «جلسه»، «agent».
- **۳ Webhook** (Project، Task، Timesheet؛ `webhook_docevent = on_update`، `request_url = <--webhook-url>`، `request_structure = Form`
  یا JSON با `name`, `doctype`, `modified`، `enable_security = 1`، `webhook_secret = <--webhook-secret یا env>`) — فقط اگر
  `--webhook-url` داده شد؛ بی آن «skip» چاپ شود.
- Role: نقش‌های استاندارد `Projects User`/`Projects Manager` فقط **وجودشان سنجیده** می‌شود (ساخته نمی‌شوند).

## رفتار
- ورودی: `--site <baseUrl>` (یا env `ERPNEXT_DEV_BASE_URL`)، `--host <Host header>` اختیاری (env `ERPNEXT_DEV_HOST`)، کلید از env
  `ERPNEXT_PROVISIONER_KEY/SECRET` (هدر `Authorization: token k:s`)، `--dry-run`، `--webhook-url`، `--env-file <path>` (پیش‌فرض
  `apps/smart-org/.env.local` اگر هست؛ parse ساده، هیچ secret چاپ نشود).
- هر قلم: GET ⇒ نبود ⇒ POST؛ بود ولی فیلدهای مشخص‌شده فرق دارد ⇒ PUT فقط همان فیلدها؛ برابر ⇒ «ok». خروجی هر خط
  `create|update|ok|skip <doctype> <name>` و پایان `N changes`. `--dry-run` هیچ POST/PUT نمی‌زند ولی همان شمارش را می‌دهد.
- نگهبان prod: اگر baseUrl/host شامل `erp.aatilis.ir` است و `--i-know-this-is-prod` نیامده ⇒ خروج ۲ با پیام. (کارت ۱۱ با تأیید سعید.)
- خطای 502/timeout ⇒ پیام روشن «ERP در دسترس نیست» و خروج ۱.
- منطق «تعریف مطلوب» در یک فایل داده (`scripts/erpnext/desired.mjs`) جدا از اجراکننده (`provision.mjs`)؛ کارت ۱۲ و مشتری‌ها از همان استفاده می‌کنند.
- `scripts/erpnext/README.md` کوتاه: اجرا، env، نگهبان prod.
- نیازی به `@atlas/erpnext` (کارت ۳ موازی است) نیست؛ کلاینت کوچک داخلی بنویس.

## پذیرش
1. `node --check` و اجرای `node scripts/erpnext/provision.mjs --site http://127.0.0.1:9 --dry-run` ⇒ پیام «ERP در دسترس نیست»، خروج ۱.
2. یک سرور fake ی کوچک (`scripts/erpnext/provision.selftest.mjs`، `node:http`، در حافظه) که GET/POST/PUT ی `/api/resource/*` را
   شبیه‌سازی کند: اجرای اول ⇒ `15 changes` (۷+۵+۳ با `--webhook-url`)، اجرای دوم ⇒ `0 changes`. خودآزمون را اجرا کن و خروجی را گزارش کن.
3. نگهبان prod: `--site https://erp.aatilis.ir --dry-run` ⇒ خروج ۲.
4. **سنجش زنده روی dev فقط اگر** `apps/smart-org/.env.local` کلیدهای `ERPNEXT_PROVISIONER_*` را دارد (کارت ۱ ی CORE). نبود ⇒ «منتظر کارت ۱» در گزارش، نه شکست.
   بود ⇒ دو اجرای پیاپی، دومی `0 changes`؛ و `GET Custom Field?filters=[["fieldname","like","atlas_%"]]` ⇒ ۷.

## کامیت
`git add scripts/erpnext` فقط؛ `feat(smart-org): erpnext provision script — custom fields, activity types, webhooks (SMO-M41 card 2)`.
checkout مشترک است: هیچ فایل دیگری stage نشود.
