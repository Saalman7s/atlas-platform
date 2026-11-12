# کارت ۱۷ — درخواست اجرای prod برای CORE (SMO-M63، ۱۴۰۵/۰۸/۲۱)

> اجرا **فقط با تأیید مستقیم سعید در چت CORE-M80** (پیام PMO کافی نیست). SMO روی prod چیزی تغییر نداده است.
> هدف: کارت‌های ۱۲–۱۶ و ۱۸ فاز ۲ (`PLAN-PHASE2.md`) روی `smart.aatilis.ir` (3029) و `erp.aatilis.ir`: منشی (sec01) مدیر پروژه، آیکون «پروژه‌ها»، combobox ها، صفحه‌ی مشتری‌ها، پروژه‌های قدیمی ERP در پنل، تسک‌های اطلس در ERP.
> پیش‌نیاز: کارت ۱۱ (`CARD-11-PROD-REQUEST.md`) اجرا شده — `/etc/atlas/erpnext-prod.env`، `ErpSiteLink` ی aatilis و Webhook ها سر جایشان‌اند.

## واقعیت‌های سنجیده

| قلم | واقعیت |
|---|---|
| کد prod | `smo-prod-15`؛ main امروز `65d1cbee` (یا بعدتر) |
| migration های تازه از `smo-prod-15` | **دو تا**: (الف) `20261112012504_user_login_code_preference` از SMO-M56 — enum تازه + ستون با default **و `DELETE FROM "MessengerLinkToken"; DELETE FROM "MessengerLink";`** (رفع حفره‌ی امنیتی پیوند پیام‌رسان؛ همه‌ی کاربرها باید پیام‌رسان را از پروفایل دوباره وصل کنند — سعید پیش از deploy بداند). (ب) `20261112153854_pm_manager_flag` — فقط `ADD COLUMN "pmManager" BOOLEAN NOT NULL DEFAULT false` |
| اسکریپت deploy | `aatilis_ops/اسناد/فنی/سرور دفتر/scripts/smart-org-prod-deploy.sh` (تگ rollback خودکار `smo-prod-rollback-N`، برگشت خودکار اگر health ۲۰۰ نشد، دستی `--rollback <تگ>`) |
| ابزار | `scripts/erpnext/provision.mjs`، `scripts/erpnext/import-atlas-tasks.mjs` (فقط می‌سازد، هرگز ویرایش/حذف)، `apps/smart-org/scripts/pm/{provision-erp-users,adopt-erp-projects}.ts` — از چک‌اوت اصلی `REPO` با env ی prod، مثل کارت ۱۱ |
| داده | `docs/core/ops/tasks/atlas-tasks.json`: ۲۲۱ ردیف باز از ۱۳ اپ (استخراج قطعی، بی Ollama) |

متغیرها: `ERP=http://192.168.2.9:8084`، `HOST=erp.aatilis.ir`، `REPO=/home/saeed/projects/atlas-platform`، env ها: `/etc/atlas/erpnext-prod.env` و `/etc/atlas/smart-org-panel-prod.env`.

## گام‌ها

| # | کار | دستور/روش | سنجش | rollback |
|---|---|---|---|---|
| ۰ | **بکاپ** | CT 103: `pg_dump smart_org_prod > ~/backups/smart-org/smart_org_prod-pre-card17-$(date +%F-%H%M).sql`؛ CT 100: `docker exec erpnext-personal-backend bench --site erp.aatilis.ir backup --with-files` + `zfs snapshot rpool/data/subvol-100-disk-{0,1}@smo-m63-pre-card17` | مسیر/حجم فایل‌ها؛ `zfs list -t snapshot \| grep smo-m63` | — |
| ۱ | sync ی 3019 (dev) به main | تگ پیش از sync؛ build ی `@atlas/erpnext` و `@atlas/ui`؛ `db:migrate` ی dev (pm_manager از قبل روی `smart_org_db` است) ⇒ SMO کارت ۲۰ (تست مرورگر) را اجرا می‌کند | 3019 آیکون «پروژه‌ها» در خانه‌ی دوم ستون آیکون | تگ پیش از sync |
| ۲ | deploy ی prod | تگ تازه `smo-prod-16` روی main پس از سبز شدن کارت ۲۰ ⇒ `ssh server01 'pct exec 103 -- bash -s smo-prod-16' < smart-org-prod-deploy.sh` | `/login` ۲۰۰؛ `prisma migrate status` ⇒ up to date؛ ستون `Membership.pmManager` و `User.loginCodePreference` هست | `--rollback smo-prod-rollback-N`؛ ستون‌های اضافی بی‌ضررند؛ ردیف‌های پاک‌شده‌ی Messenger فقط از dump گام ۰ (عمداً برنمی‌گردند) |
| ۳ | provision ی ERP (Custom DocPerm ی Customer برای Projects User با read+select؛ Custom Field `atlas_app` روی Project) | `cd $REPO; set -a; . /etc/atlas/erpnext-prod.env; set +a; node scripts/erpnext/provision.mjs --site $ERP --host $HOST --webhook-url http://192.168.2.11:3029/api/public/erp-webhook --webhook-secret "$ERPNEXT_WEBHOOK_SECRET" --i-know-this-is-prod --dry-run` ⇒ مرور ⇒ بی `--dry-run` ⇒ بار سوم | اجرای دوم `0 changes` | حذف همان Custom DocPerm و Custom Field `atlas_app` در Desk |
| ۴ | منشی = مدیر پروژه | تیک «مدیر پروژه» برای Membership ی sec01 در ویرایش کاربر (OWNER) روی prod ⇒ `cd $REPO/apps/smart-org; set -a; . /etc/atlas/smart-org-panel-prod.env; . /etc/atlas/erpnext-prod.env; set +a; ../../node_modules/.bin/tsx scripts/pm/provision-erp-users.ts --workspace aatilis` | `errors:0`؛ sec01 در ERP نقش Projects Manager دارد؛ sec01 در پنل پروژه می‌سازد | تیک خاموش ⇒ همان اسکریپت |
| ۵ | پروژه‌های قدیمی ERP در پنل | همان env ⇒ `tsx scripts/pm/adopt-erp-projects.ts --workspace aatilis --dry-run --all` ⇒ **فهرست به سعید** ⇒ تأیید ⇒ `--all --i-know-this-is-prod` (یا `--name PROJ-…` تک‌تک) | پروژه‌های قدیمی در فهرست پنل؛ اجرای دوم ⇒ ۰ | `atlas_workspace_id` همان پروژه‌ها خالی شود (خروجی dry-run نگه داشته شود) |
| ۶ | تسک‌های اطلس در ERP | `cd $REPO; set -a; . /etc/atlas/erpnext-prod.env; set +a; node scripts/erpnext/import-atlas-tasks.mjs --site $ERP --host $HOST --workspace-id <id ی Workspace aatilis در smart_org_prod> --file docs/core/ops/tasks/atlas-tasks.json --i-know-this-is-prod --dry-run` ⇒ شمار به‌ازای اپ به سعید ⇒ تأیید ⇒ بی `--dry-run` | ۱۳ Project با `atlas_app`؛ اجرای دوم ⇒ ۰ ساخت | حذف Project های دارای `atlas_app` و تسک‌هایشان (فهرست ساخته‌ها از خروجی اجرا نگه داشته شود) |
| ۷ | ledger به prod | پیش‌فرض پرسش ۳ TASK_MANAGEMENT §۷: کاربر سرویس مشترک `atlas-manager@aatilis.ir` (Projects User) با کلید جدا ⇒ `~/.config/atlas/erpnext.env` (۰۶۰۰، بیرون گیت) روی CT 103 به prod | `ledger.sh task-find --app smart-org` تسک‌های prod را نشان می‌دهد | برگرداندن فایل env به dev |

## ترتیب و تأیید

۰ ⇒ ۱ ⇒ (SMO: کارت ۲۰ سبز) ⇒ ۲ ⇒ ۳ ⇒ ۴ ⇒ ۵ (تأیید دوم سعید روی فهرست) ⇒ ۶ (تأیید سوم روی شمار) ⇒ ۷. گام‌های ۰–۱ prod را لمس نمی‌کنند و می‌توانند جدا جلو بروند.
هیچ restart ی ERPNext لازم نیست؛ restart ی پنل را خود اسکریپت deploy انجام می‌دهد. کلید/secret در هیچ پیام یا سندی نیاید.
