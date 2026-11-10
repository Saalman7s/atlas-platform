# کارت ۹ — Webhook ی ERPNext ⇒ `/api/public/erp-webhook` (HMAC) ⇒ `Notification`

> SMO-M42 · موج د (پس از فرود ۶، ۷، ۸) · کارگر impl-feature · برنامه: `../PLAN.md` §۲ «تازه‌سازی»، §۴.۳
> **پیش‌نیاز:** کارت ۵ (`ErpSiteLink.webhookSecretEnc` پر شده با `scripts/pm/link-erp-site.ts`) و کارت ۶ (`lib/pm/types.ts`).
> مالک مسیر: `apps/smart-org/app/api/public/erp-webhook/**` · `apps/smart-org/lib/pm/notify.ts` ·
> و **فقط** تابع `webhookDocs` در `scripts/erpnext/desired.mjs` + تابع `ensureWebhook` در `scripts/erpnext/provision.mjs`
> + کامنت شمارش در `scripts/erpnext/provision.selftest.mjs` (کارت ۲ فرود آمده؛ این دو تابع هرگز زنده اجرا نشده‌اند و **خراب‌اند** — بند ۱).
> به `lib/pm/{erp-site,provision-user,projects,tasks,timesheets}.ts` و هیچ صفحه‌ای دست نزن.

## وضع زنده (SMO-M42 با آزمون زنده روی dev سنجید — این‌ها حدس نیستند)
سایت dev `http://192.168.2.9:8085`، کلیدها در `apps/smart-org/.env.local` (`ERPNEXT_DEV_BASE_URL`, `ERPNEXT_PROVISIONER_KEY/SECRET`؛ چاپ/کامیت نکن).
- **امضا تأیید شد:** هدر `X-Frappe-Webhook-Signature` = `base64( HMAC-SHA256( webhook_secret, <بایت‌های خامِ بدنه> ) )`.
  با یک گیرنده‌ی واقعی روی `192.168.2.11:3999` سنجیده شد و محاسبه‌ی ما **بیت‌به‌بیت** برابر هدر درآمد.
  ⇒ بدنه را با `await req.text()` بخوان و HMAC را روی همان رشته بگیر؛ `req.json()` ی اول = امضای شکسته. مقایسه با `crypto.timingSafeEqual`.
- بدنه **بی هدر `content-type`** می‌آید (هدرها فقط host/user-agent `python-requests`/accept/accept-encoding/connection/content-length)
  ⇒ به content-type تکیه نکن؛ `JSON.parse` ی دستی روی متن.
- بدنه JSON ی زیباشده با کلیدهای **مرتب الفبایی** و `indent=1` است (یعنی هر بازسازی JSON امضا را خراب می‌کند).
- ⚠️ `request_structure` روی DocType ی `Webhook` فقط سه گزینه دارد: `''` / `'Form URL-Encoded'` / `'JSON'`. مقدار `'Form'` ی فعلی
  `desired.mjs` **نامعتبر** است، و بی `webhook_data`/`webhook_json` بدنه **خالی** می‌شود ⇒ ما `'JSON'` + `webhook_json` (قالب Jinja) می‌خواهیم.
- ⚠️ insert ی `Webhook` بی `name` ⇒ `ValidationError: "Please set the document name"` (سنجیده). `ensureWebhook` ی فعلی `name` نمی‌دهد ⇒ می‌شکند.
  نام‌های ثابت و idempotent بگذار، مثل `atlas-task-on-update`.
- ⚠️ **`frappe.desk.form.assign_to.add` هیچ webhook ی `on_update` ی Task را آتش نمی‌زند** (سنجیده). اعلانِ «تسک به تو واگذار شد» فقط از راه
  `ToDo` می‌آید: webhook ی `doctype=ToDo`, `webhook_docevent=after_insert` با `condition: doc.reference_type == "Task"` سنجیده شد و بدنه‌اش
  `allocated_to`, `assigned_by`, `reference_type`, `reference_name`, `status`, `date` را درست آورد.
- `Task` ی `on_update` کار می‌کند (سنجیده) ولی **تغییر قبلی را نمی‌دهد** ⇒ هم‌رسانی تکراری قطعی است؛ dedup لازم است (بند ۴).
- آدرس گیرنده‌ی dev: **`http://192.168.2.11:3019/api/public/erp-webhook`** (smart-org ی dev روی همین CT 103؛ `ss -ltn` نشان داد 3019 روی
  `0.0.0.0` گوش می‌دهد و تماس از CT 100 به `192.168.2.11` در آزمون زنده رسید). `timeout` ی Webhook پیش‌فرض ۵ ثانیه است ⇒ هندلر باید **سریع** پاسخ دهد.

## مدل اعلان موجود (بخوان، تغییر نده)
`packages/core/database/prisma/smart-org/schema.prisma` ⇒ `model Notification { id userId workspaceId? type title message link?
priority isRead deliveredVia createdAt readAt }` و نوع `TASK_ASSIGNED` از قبل در کامنت `type` هست. زنگوله: `app/api/notifications/route.ts`
و `shared.ts` (`notificationScope`: `userId` + `workspaceId` ی فعال یا `null`) — پس `userId` **و** `workspaceId` را درست پر کن وگرنه دیده نمی‌شود.
هیچ migration ی تازه در این کارت.

## تصمیم معماری (PLAN را این‌جا اصلاح می‌کنیم)
- **هیچ `revalidateTag`.** صفحه‌های کارت‌های ۶–۸ همه `dynamic = 'force-dynamic'` اند (الگوی این اپ) ⇒ کشی نیست که باطل شود. کار webhook
  فقط نوشتن `Notification` است؛ زنگوله خودش poll می‌کند.
- سه رویدادی که ساخته می‌شود: `ToDo/after_insert` (واگذاری)، `Task/on_update` (تغییر وضعیت و نزدیک‌شدن مهلت)، `Project/on_update`
  (وضعیت `Completed`). **webhook ی Timesheet در فاز ۱ ساخته نمی‌شود** (چیزی برای اعلان ندارد؛ فاز ۲ ledger).
- تطبیق کاربر ERPNext ⇒ کاربر smart-org فقط از `ErpUserLink.erpUser` (و `workspaceId` از `Membership`). کاربر ناشناس ⇒ ۲۰۰ ی بی‌اثر، نه خطا.

## کار
1. `scripts/erpnext/desired.mjs` ⇒ `webhookDocs({ webhookUrl, webhookSecret })` را بازنویسی کن: چهار قلم شد سه ردیف با `name` ی ثابت،
   `request_structure: 'JSON'`، `webhook_json` ی Jinja که فقط فیلدهای لازم را می‌دهد (برای Task: `doctype,name,status,subject,project,
   exp_end_date,owner,modified_by,atlas_session_code`؛ برای ToDo: `name,reference_type,reference_name,allocated_to,assigned_by,status`؛
   برای Project: `name,project_name,status,atlas_workspace_id`)، `enable_security: 1`، `webhook_secret`، `request_method: 'POST'`,
   `timeout: 5`, و برای ToDo `condition: 'doc.reference_type == "Task"'`. در `provision.mjs` ی `ensureWebhook` هم `name` را در insert بفرست.
   کامنت شمارش سطر ۶ ی `provision.selftest.mjs` را با واقعیت تازه هم‌تراز کن و selftest را اجرا کن.
2. `app/api/public/erp-webhook/route.ts` — `POST` فقط: `const raw = await req.text()` ⇒ secret را از `ErpSiteLink` ی **همان سایت** بگیر
   (هدر سایت نداریم؛ اگر بیش از یک ردیف `ErpSiteLink` بود، همه را امتحان کن و اولین امضای درست را بپذیر) ⇒ امضای غلط/نبود هدر ⇒ `401`
   و هیچ کار دیگری. `export const dynamic = 'force-dynamic'`.
   ⚠️ مسیر عمداً زیر `/api/public/` است: `apps/smart-org/proxy.ts` سطر ۲۱ هر چیزی با پیشوند `/api/public` را بی سشن رد می‌کند و بقیه‌ی
   `/api/**` را ۴۰۱ می‌کند (سنجیده) ⇒ **به `proxy.ts` دست نزن** و آدرس PLAN (`/api/erp/webhook`) را به‌کار نبر؛ گارد این مسیر HMAC است.
3. `lib/pm/notify.ts` — `handleErpEvent(payload)`: برای ToDo ⇒ اعلان `TASK_ASSIGNED` به `allocated_to` («تسک ‹موضوع› به شما واگذار شد»،
   `link: /dashboard/projects/<project>/tasks`؛ موضوع تسک را با کلاینت provisioner بخوان). برای Task ⇒ اگر `status` در
   `Completed`/`Pending Review` است، اعلان به مسئول‌ها و سازنده (`owner`). برای Project ⇒ `Completed` ⇒ اعلان به OWNER/ADMIN ی workspace.
4. dedup: پیش از ساخت، اگر اعلانی با همان `userId` + `type` + `link` + `message` در ۱۰ دقیقه‌ی گذشته هست ⇒ هیچ. (چون `on_update` پشت‌سرهم می‌آید.)
5. پاسخ همیشه سریع و `200 {"ok":true}` پس از امضای درست — حتی اگر گیرنده‌ی اعلان پیدا نشود؛ خطای داخلی را لاگ کن و ۲۰۰ بده (Frappe retry ندارد و
   صفِ خطا در Desk پر می‌شود). هیچ secret در لاگ یا پاسخ.
6. `provision.mjs --site http://192.168.2.9:8085 --webhook-url http://192.168.2.11:3019/api/public/erp-webhook --env-file apps/smart-org/.env.local`
   را روی dev اجرا کن (اول `--dry-run`)، و در پایانِ کار سه ردیف Webhook را **نگه دار** (کارت ۱۰ لازمشان دارد).

## پذیرش (خودت اجرا کن، خروجی در گزارش)
- `node_modules/.bin/tsc --noEmit -p apps/smart-org` سبز؛ `node scripts/erpnext/provision.selftest.mjs` سبز.
- `curl -X POST http://192.168.2.11:3019/api/public/erp-webhook -d '{"doctype":"Task"}'` بی هدر امضا ⇒ `401`؛ با امضای ساختگی ⇒ `401`.
- دو اجرای پیاپی `provision.mjs` با `--webhook-url` ⇒ دومی برای هر سه Webhook «ok» (بی تغییر).
- زنده: روی dev یک تسک آزمون بساز و با `frappe.desk.form.assign_to.add` به کاربر ERPNext ی یکی از اعضای fixture واگذارش کن ⇒ در
  `smart_org_db` یک ردیف `Notification` با `type='TASK_ASSIGNED'` و `userId` ی همان عضو و `workspaceId` ی درست در **< ۵ ثانیه**
  (زمان را گزارش کن). واگذاری دوباره‌ی همان ⇒ ردیف تکراری ساخته نشود. در پایان تسک آزمون و ردیف اعلان آزمون را پاک کن.
- **تست مرورگر نه** (کارت ۱۰ زنگوله را می‌بیند).

## کامیت
`git add apps/smart-org/app/api/public/erp-webhook apps/smart-org/lib/pm/notify.ts scripts/erpnext/desired.mjs scripts/erpnext/provision.mjs scripts/erpnext/provision.selftest.mjs`
⇒ `feat(smart-org): ERPNext webhook receiver with HMAC and task notifications (SMO-M42 card 9)`. `git status` تازه؛ checkout مشترک است.
