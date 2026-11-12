# HANDOFF — فاز ۲ پروژه‌ها (SMO-M60 ⇒ SMO-M61)

> ۱۴۰۵/۰۸/۲۱ · برنامه: `PLAN-PHASE2.md` · سند تسک: `docs/core/ops/TASK_MANAGEMENT.md` · فاز ۱: `HANDOFF.md` (کارت ۱۱ روی prod اجرا شد، پذیرش سعید مانده).

## وضعیت کارت‌ها (همه روی main؛ tsc سبز؛ هیچ تغییری روی prod)

| # | کارت | وضعیت | کامیت |
|---|---|---|---|
| ۱۲ | `Membership.pmManager` + migration `20261112153854_pm_manager_flag` + نقش ERP `Projects Manager` + تیک در ویرایش کاربر | ✅ dev: sec01 روشن، با کلید خودش پروژه ساخت | 254c0dd2 |
| ۱۳ | ستون آیکون نقش‌محور؛ «پروژه‌ها» خانه‌ی ۲، «مدیرها» خانه‌ی ۴ | ✅ | 5cb527ef |
| ۱۴ | `AsyncCombobox` در `@atlas/ui` + `/api/pm/lookup` | ✅ (lookup زنده با sec01 در مرورگر سنجیده نشده) | b1f2cd98 |
| ۱۵ | فرم‌ها ⇒ combobox (مشتری، تسک والد، مسئول، نوع فعالیت، پروژه/تسک در ثبت ساعت) | ✅ | 784c6769 |
| ۱۶ | Custom DocPerm ی Customer برای Projects User، صفحه‌ی مشتری‌ها، pmManager در سشن/منو، `adopt-erp-projects.ts` | ✅ مدیر روی dev سنجید (provision دوم 0، MEMBER مشتری می‌خواند، adopt dry⇒real⇒0) | f4161ca3، 53040fa2 |
| ۱۸ | Custom Field `atlas_app` + استخراج قطعی ۲۲۱ ردیف باز از ۱۳ اپ ⇒ `docs/core/ops/tasks/atlas-tasks.json` | ✅ (Ollama کار می‌کند ولی برای idempotency استفاده نشد) | ddcf0330 |
| ۱۸b | `import-atlas-tasks.mjs` (فقط ساخت، هرگز ویرایش/حذف) + selftest | ✅ روی dev اجرا شده (`task-find --app mizban` تسک‌ها را نشان می‌دهد) — شمار per-app را جانشین یک بار با dry-run بسنجد | 3aaffad0 |
| ۱۹-سند | `TASK_MANAGEMENT.md` | ✅ | bae5f595 |
| ۱۹-ابزار | `ledger.sh claim --task`، کامنت add-session، `task-find` | 🟡 کارگر پیش از تست خودش متوقف شد (روی prompt ی پاک‌سازی /tmp). مدیر: `bash -n`، `open`، `task-find` سبز. **مانده:** تست claim --task/add-session روی فایل دفتر آزمایشی (نه sessions.jsonl) + حذف کامنت آزمایشی؛ پاک‌سازی فایل‌های موقت تست کارگر در `/tmp` (فقط مسیر خود تست) | 7c1bc7c8 |
| ۱۷ | بسته‌ی prod برای CORE | ⏳ پایین |
| ۲۰ | تست مرورگر یک‌باره روی 3019 | ⏳ پس از sync ی 3019 |

`~/.config/atlas/erpnext.env` (۶۰۰، بیرون گیت) برای ledger به dev اشاره دارد.

## پرسش‌های باز سعید (پیش‌فرض اجرا می‌شود)
PLAN-PHASE2: (۱) جای چت = خانه‌ی ۴ ستون آیکون (۲) کارتابل PMO موازی. TASK_MANAGEMENT §۷: (۱) Project به‌ازای اپ، فاز = Milestone (۲) کارتابل موازی (۳) کاربر سرویس مشترک برای مدیرهای Claude (۴) فقط ردیف‌های باز.

## کارت ۱۷ — بسته‌ی prod (اجرا فقط با تأیید مستقیم سعید در چت CORE-M80؛ جانشین سند `CARD-17-PROD-REQUEST.md` را با همین ترتیب بنویسد)

| # | گام | سنجش | rollback |
|---|---|---|---|
| ۰ | بکاپ: `pg_dump smart_org_prod`؛ `bench backup` ی erp.aatilis.ir + snapshot ZFS (الگوی CARD-11) | مسیر فایل‌ها | — |
| ۱ | sync ی 3019 (dev) به main + build ی `@atlas/erpnext` و `@atlas/ui` + `db:migrate` ی dev (pm_manager از قبل روی smart_org_db است) ⇒ تست کارت ۲۰ | 3019 آیکون پروژه را نشان می‌دهد | تگ پیش از sync |
| ۲ | deploy ی prod با `smart-org-prod-deploy.sh` روی تگ تازه (شامل migration `20261112153854_pm_manager_flag`، فقط ADD COLUMN با default) | `/login` 200، `migrate status` up to date | `--rollback <تگ>`؛ ستون اضافی بی‌ضرر است |
| ۳ | `provision.mjs --site http://192.168.2.9:8084 --host erp.aatilis.ir --webhook-url http://192.168.2.11:3029/api/public/erp-webhook --webhook-secret <همان کارت ۱۱> --i-know-this-is-prod` (dry-run اول) ⇒ Custom DocPerm ی Customer/Projects User (read+select) و Custom Field `atlas_app` | اجرای دوم 0 changes | حذف همان Custom DocPerm و Custom Field |
| ۴ | `pmManager=true` برای Membership ی sec01 روی prod (تیک در ویرایش کاربر یا SQL) ⇒ `provision-erp-users.ts --workspace aatilis` | sec01 در ERP نقش Projects Manager | تیک خاموش ⇒ همان اسکریپت |
| ۵ | `adopt-erp-projects.ts --workspace aatilis --dry-run --all` ⇒ **فهرست به سعید** ⇒ اجرای واقعی با `--i-know-this-is-prod` (یا `--name` تک‌تک) | پروژه‌های قدیمی در فهرست پنل | `atlas_workspace_id` همان پروژه‌ها را خالی کن (فهرست dry-run نگه‌داری شود) |
| ۶ | `import-atlas-tasks.mjs --site … --host erp.aatilis.ir --workspace-id <aatilis ی prod> --file docs/core/ops/tasks/atlas-tasks.json --dry-run` ⇒ تأیید سعید ⇒ واقعی | اجرای دوم 0 | حذف Project های `atlas_app` و تسک‌هایشان (اسکریپت فقط می‌سازد ⇒ فهرست ساخته‌ها از خروجی) |
| ۷ | `~/.config/atlas/erpnext.env` برای ledger: بعد از جواب پرسش ۳ (کاربر سرویس) به prod اشاره کند | `ledger.sh task-find --app smart-org` | برگرداندن به dev |

## کار اول جانشین
1. تست مانده‌ی کارت ۱۹-ابزار (بالا) با `impl-verify`.
2. نوشتن `CARD-17-PROD-REQUEST.md` از جدول بالا ⇒ PMO ⇒ CORE-M80.
3. پس از sync ی 3019: کارت ۲۰ با `impl-tester` (منشی: آیکون ⇒ پروژه ⇒ مشتری از combobox ⇒ تسک ⇒ واگذاری؛ مشتری‌ها؛ ledger task-find).
4. مرحله‌های بعدی TASK_MANAGEMENT §۵ (Timesheet از ledger، قالب HANDOFF با لینک Task).
