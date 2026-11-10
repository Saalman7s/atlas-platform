# کارت ۵ — تأمین کاربر: Membership ⇒ User + کلید ERPNext، لغو با غیرفعال‌شدن عضو

> SMO-M42 · موج ب · کارگر impl-feature · برنامه: `../PLAN.md` §۲ «احراز Next ⇄ ERPNext»، §۴.۲
> مالک مسیر: `apps/smart-org/lib/pm/**`، `apps/smart-org/app/api/pm/provision/**`، `apps/smart-org/scripts/pm/**`،
> `apps/smart-org/package.json` (فقط افزودن `@atlas/erpnext`)، و **فقط** نقطه‌ی غیرفعال/فعال‌سازی عضو در API ی موجود
> (پیدا کن کجاست: احتمالاً `apps/smart-org/app/api/users/[id]/**` — یک فراخوانی hook، نه بازنویسی).

## وضع زنده (سنجیده‌ی SMO-M42 روی dev)

- سایت dev: `http://192.168.2.9:8085` (بی هدر Host). کلیدهای provisioner در `apps/smart-org/.env.local` هستند:
  `ERPNEXT_DEV_BASE_URL`، `ERPNEXT_PROVISIONER_KEY`، `ERPNEXT_PROVISIONER_SECRET` (گیت‌ایگنور؛ هرگز چاپ/کامیت نکن).
- `provision.mjs` اجرا شده: ۷ Custom Field (`atlas_membership_id` روی User هست)، ۵ Activity Type. Company ی dev: `Aatilis Dev`.
- با curl سنجیده شد و کار می‌کند:
  - `POST /api/resource/User` با `{email, first_name, user_type:"System User", send_welcome_email:0, atlas_membership_id, roles:[{role:"Projects User"}]}`
  - `POST /api/method/frappe.core.doctype.user.user.generate_keys` با `{user}` ⇒ `message.{api_key, api_secret}` (هر بار secret تازه)
  - کلید کاربر ⇒ `GET /api/resource/Task` = 200؛ `PUT User {enabled:0}` ⇒ همان کلید 401.
- ⚠️ در v16 فقط `Projects User` روی DocType ی `Task` مجوز دارد (`Projects Manager` ندارد) ⇒ PM ها **هر دو** نقش را می‌گیرند.
- ⚠️ provisioner مجوز `Employee` ندارد و dev داده‌ی HR ندارد ⇒ **Employee ساخته نمی‌شود** (فاز ۱؛ Timesheet با `user`). PLAN را بر همین بخوان.

## کار

1. وابستگی `"@atlas/erpnext": "workspace:*"` به `apps/smart-org/package.json` + الگوی مصرف پکیج‌های core در همین اپ را دنبال کن
   (`transpilePackages`/dist — ببین `@atlas/*` های دیگر در `next.config.*` چطورند). `pnpm install` روی میزبان (نه داخل کانتینر)؛ حافظه‌ی
   LXC 103 تنگ است — بیلد کامل `next build` نزن، فقط `tsc`.
2. `lib/pm/erp-site.ts` — `getErpSite(workspaceId)`: ردیف `ErpSiteLink` را بخوان، secret ها را با `lib/ai/crypto.ts` باز کن، کلاینت
   `createErpClient` ی provisioner بساز؛ و `getUserErpClient(membershipId)` برای کلید per-user (کارت‌های ۶–۸ از این می‌خوانند). بی ردیف ⇒
   خطای تایپ‌شده‌ی «ERP برای این محیط کاری وصل نیست». فقط سرور (`import 'server-only'` اگر الگوی اپ همین است).
3. `lib/pm/provision-user.ts`:
   - `provisionMembership(membershipId)` — idempotent: اگر `ErpUserLink` ی فعال هست ⇒ هیچ. وگرنه User ی ERPNext را بساز یا (اگر با
     همان `atlas_membership_id` یا ایمیل هست) فعال کن و نقش‌ها را هم‌تراز کن، `generate_keys`، ردیف `ErpUserLink` (secret رمز‌شده) را upsert کن
     (`revokedAt=null`).
   - نام User: `User.email` اگر هست، وگرنه `m-<membershipId>@users.atlas.invalid` (کاربرهای smart-org با موبایل وارد می‌شوند).
   - نقش‌ها: همه `Projects User`؛ `OWNER`/`ADMIN`/`MANAGER` + `Projects Manager`. `VIEWER` ⇒ تأمین **نمی‌شود** (فاز ۱).
   - `revokeMembership(membershipId)` — `PUT User {enabled:0}` + `revokedAt=now()`. خطای ERP (502/timeout) لغو را در smart-org نمی‌شکند:
     `revokedAt` همان‌جا ثبت و خطا لاگ شود.
4. `app/api/pm/provision/route.ts` — `POST` (فقط OWNER/ADMIN ی workspace، با گارد موجود): بدنه `{membershipId}` یا `{all:true}` (همه‌ی
   Membership های فعال غیر VIEWER). پاسخ: شمار ساخته/موجود/ردشده، **هیچ secret**.
5. hook لغو: جایی که `Membership.isActive` به `false` می‌رود ⇒ `revokeMembership`؛ به `true` برمی‌گردد ⇒ `provisionMembership`
   (اگر ErpSiteLink دارد). بی ErpSiteLink ⇒ بی‌صدا هیچ.
6. `scripts/pm/link-erp-site.ts` (اجرا با `tsx` یا الگوی اسکریپت‌های موجود اپ) — `--workspace <slug>`: ردیف `ErpSiteLink` را از env
   (`ERPNEXT_DEV_BASE_URL`، `ERPNEXT_PROVISIONER_KEY/SECRET`، `ERPNEXT_WEBHOOK_SECRET` و اگر نبود یک secret تصادفی ۴۸ بایتی) upsert
   کند. روی dev برای workspace ی آتیلیس اجرایش کن.

## پذیرش (روی dev، خودت اجرا کن و خروجی را در گزارش بگذار)

- `tsc --noEmit` ی `apps/smart-org` سبز (از `node_modules/.bin`).
- `link-erp-site` اجرا شد ⇒ یک ردیف `ErpSiteLink`.
- تأمین همه‌ی Membership های فعال workspace ی آتیلیس (از تابع یا با یک اسکریپت کوچک، لازم نیست سرور 3019 را صدا بزنی) ⇒ برای هر
  کاربر fixture ی هر نقش (`docs/smart-org/testing/DEV_LOGIN.md` و seed) User در ERPNext با `atlas_membership_id` درست
  (`GET /api/resource/User?filters=[["atlas_membership_id","is","set"]]`)؛ اجرای دوم ⇒ هیچ ساخت تازه.
- با کلید per-user یکی از آن‌ها `getList('Task')` ⇒ 200؛ `revokeMembership` ⇒ همان کلید 401؛ `provisionMembership` دوباره ⇒ کلید تازه 200.
  عضو را در smart-org به وضع اول برگردان.
- هیچ secret در لاگ، پاسخ API یا گزارش.

## کامیت

`feat(smart-org): ERPNext user provisioning per membership (SMO-M42 card 5)` — فقط مسیرهای مالک + `pnpm-lock.yaml`.
پیش از کامیت `scripts/ops/ledger.sh` لازم نیست (مدیر claim کرده). checkout مشترک است: فقط `git add <مسیر>`.
