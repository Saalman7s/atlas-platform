# کارت ۱۱ — درخواست اجرای prod برای CORE (SMO-M59، ۱۴۰۵/۰۸/۲۱)

> اجرا **فقط با تأیید مستقیم سعید در چت CORE** (پیام PMO کافی نیست). SMO روی prod چیزی تغییر نداده است.
> هدف: صفحه‌ی «پروژه‌ها» روی `smart.aatilis.ir` (3029) به `erp.aatilis.ir` وصل شود و سعید یک پروژه‌ی واقعی بسازد.

## واقعیت‌های سنجیده (پیش از درخواست)

| قلم | واقعیت |
|---|---|
| کد prod | `smo-prod-15` (`6d8575b4`) همه‌ی کد مدیریت پروژه (کارت ۲–۹) و رفع «دیرکرد» `63557890` را **دارد**؛ `scripts/smart-org-prod-deploy.sh` از پیش `pnpm --filter @atlas/erpnext build` دارد ⇒ **Dockerfile لازم نیست** (prod = یونیت systemd ی `next start`، نه داکر) و **deploy ی کد برای کارت ۱۱ لازم نیست** |
| migration | `pm_erp_links` جزو migration های commit‌شده است و با deploy های قبلی روی `smart_org_prod` رفته (گام ۰ می‌سنجد) |
| ERP prod | `http://192.168.2.9:8084` ⇒ `pong` از CT 103؛ frontend سایت را ثابت `erp.aatilis.ir` می‌فرستد. هیچ Custom Field/Webhook/کاربر `atlas-provisioner` روی prod نیست (CORE-M71: کلید dev روی prod ⇒ ۴۰۱) |
| گیرنده‌ی Webhook | `http://192.168.2.11:3029/api/public/erp-webhook` (همان مسیر 3019 که از CT 100 کار می‌کند؛ 3029 در `dev-port-gate` همان CIDR های 3019 را دارد) |
| ابزار | `scripts/erpnext/provision.mjs` (کامیت‌شده)، `apps/smart-org/scripts/pm/link-erp-site.ts`، و تازه `apps/smart-org/scripts/pm/provision-erp-users.ts` (CLI ی `POST /api/pm/provision {all:true}`؛ روی dev سنجیده: `{"already_active":6,"errors":0}`) — این دو اسکریپت آخر در `smo-prod-15` نیستند ⇒ از چک‌اوت اصلی `/home/saeed/projects/atlas-platform` (HEAD ≥ کامیت این سند) با env ی prod اجرا شوند؛ هیچ build/restart ی پنل لازم نیست |

## گام‌ها

متغیرها: `ERP=http://192.168.2.9:8084`، `HOST=erp.aatilis.ir`، `REPO=/home/saeed/projects/atlas-platform`، فایل secret ی تازه
`/etc/atlas/erpnext-prod.env` (root، ۰۶۰۰، بیرون از گیت) با `ERPNEXT_PROVISIONER_KEY`، `ERPNEXT_PROVISIONER_SECRET`، `ERPNEXT_WEBHOOK_SECRET`.

| # | کار | دستور/روش | سنجش |
|---|---|---|---|
| ۰ | پیش‌سنجش (فقط خواندن) | روی `smart_org_prod`: `select count(*) from "ErpSiteLink"; select count(*) from "ErpUserLink";` و `select slug from "Workspace"` | هر دو جدول وجود دارند؛ اگر ردیفی هست و `baseUrl` آن `:8085` (dev) است ⇒ در گام ۵ پاک شود (کلیدهای dev روی prod بی‌اعتبارند). slug ی آتیلیس = `aatilis` |
| ۱ | **بکاپ** | CT 100: `docker exec erpnext-personal-backend bench --site erp.aatilis.ir backup --with-files` + `zfs snapshot rpool/data/subvol-100-disk-{0,1}@smo-m59-pre-erp-prod` (همان الگوی CORE-M71). CT 103: `pg_dump smart_org_prod > ~/backups/smart-org/smart_org_prod-pre-erp-$(date +%F-%H%M).sql` | مسیر و حجم فایل‌ها ثبت؛ `zfs list -t snapshot \| grep smo-m59` |
| ۲ | کاربر provisioner روی prod | Desk یا `bench --site erp.aatilis.ir console`: User `atlas-provisioner@aatilis.ir` (System User، `send_welcome_email=0`) با نقش‌های **System Manager + Projects Manager + Projects User** (v16 فقط `Projects User` روی Task مجوز دارد) ⇒ `generate_keys` ⇒ key/secret در `/etc/atlas/erpnext-prod.env`؛ `ERPNEXT_WEBHOOK_SECRET=$(openssl rand -hex 48)` | `curl -H "Authorization: token K:S" $ERP/api/method/frappe.auth.get_logged_user` ⇒ `atlas-provisioner@aatilis.ir` |
| ۳ | Global Defaults | اگر `default_company` خالی است ⇒ «آتیلیس» (ساخت Project از آن پر می‌شود) | `GET $ERP/api/resource/Global Defaults/Global Defaults` ⇒ `default_company` |
| ۴ | provision (Custom Field، Activity Type، Webhook) | `cd $REPO; set -a; . /etc/atlas/erpnext-prod.env; set +a; node scripts/erpnext/provision.mjs --site $ERP --host $HOST --webhook-url http://192.168.2.11:3029/api/public/erp-webhook --webhook-secret "$ERPNEXT_WEBHOOK_SECRET" --i-know-this-is-prod --dry-run` ⇒ مرور خروجی ⇒ همان بی `--dry-run` ⇒ بار سوم بی `--dry-run` | اجرای دوم `0 changes`؛ ۷ Custom Field ی `atlas_%`، ۵ Activity Type، ۳ Webhook (`atlas-project-on-update`، `atlas-task-on-update`، `atlas-todo-after-insert`) |
| ۵ | link workspace | (اگر گام ۰ ردیف dev دید: `delete from "ErpUserLink"` برای آن workspace) ⇒ `cd $REPO/apps/smart-org; set -a; . /etc/atlas/smart-org-panel-prod.env; . /etc/atlas/erpnext-prod.env; set +a; ERPNEXT_DEV_BASE_URL=$ERP ../../node_modules/.bin/tsx scripts/pm/link-erp-site.ts --workspace aatilis --host $HOST` (نام env «DEV» تاریخی است؛ مقدار prod است. `ERPNEXT_WEBHOOK_SECRET` باید **همان** گام ۴ باشد، وگرنه امضا ۴۰۱ می‌شود) | `select "baseUrl","hostHeader" from "ErpSiteLink"` ⇒ `http://192.168.2.9:8084`، `erp.aatilis.ir` |
| ۶ | تأمین کاربرها | همان env ⇒ `../../node_modules/.bin/tsx scripts/pm/provision-erp-users.ts --workspace aatilis` | `errors:0`؛ اجرای دوم همه `already_active`؛ در ERP کاربرهای `m-…@users.atlas.invalid`/`tech01@`/`sec01@` با `atlas_membership_id` |
| ۷ | سنجش زنده | `curl -X POST http://192.168.2.11:3029/api/public/erp-webhook -d '{}'` ⇒ ۴۰۱؛ سعید روی `smart.aatilis.ir/dashboard/projects` یک پروژه + یک تسک با واگذاری به خودش می‌سازد ⇒ اعلان زنگوله < ۵ث | پذیرش کارت ۱۱ (PLAN §۵) |

## Rollback

| سطح | کار |
|---|---|
| فقط قطع اتصال (بی‌خطرترین) | `delete from "ErpSiteLink" where "workspaceId"=<aatilis>` روی `smart_org_prod` ⇒ صفحه پیام «ERP وصل نیست» می‌دهد؛ Webhook ها در Desk ⇒ `enabled=0` |
| برگرداندن ERP | حذف ۳ Webhook، ۷ Custom Field ی `atlas_%`، ۵ Activity Type، کاربرهای ساخته‌شده؛ یا اگر داده خراب شد: `bench --site erp.aatilis.ir restore <بکاپ گام ۱>` / `zfs rollback rpool/data/subvol-100-disk-1@smo-m59-pre-erp-prod` (این آخری هر تغییر بعدی ERP را هم برمی‌گرداند) |
| DB ی پنل | `psql smart_org_prod < <dump گام ۱>` (فقط اگر گام ۵/۶ داده را خراب کرد) |

هیچ restart ی ERPNext یا پنل در این گام‌ها لازم نیست.

## جدا: sync ی 3019 (nightly، dev)

`/srv/smart-org/atlas-platform` هنوز پیش از `63557890` (رفع «دیرکرد» برای تسک بی‌مهلت) است ⇒ ff به main + `pnpm --filter @atlas/erpnext build` + restart ی `smart-org-panel` (الگوی CORE-M73). تأیید سعید لازم نیست اگر CORE آن را جزو کار عادی dev می‌داند.
