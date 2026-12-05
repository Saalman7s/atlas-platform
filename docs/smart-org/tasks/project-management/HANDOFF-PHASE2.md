# HANDOFF — فاز ۲ پروژه‌ها (SMO-M60 ⇒ SMO-M63 ⇒ جانشین)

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
| ۱۹-ابزار | `ledger.sh claim --task`، کامنت add-session، `task-find` | ✅ SMO-M74 (۱۴۰۵/۰۹/۱۴): تست claim --task/add-session روی دفتر آزمایشی سبز؛ کامنت‌های آزمایشی (lab) و فایل‌های موقت /tmp پاک شدند. تله: دو بنچ جدا (lab 192.168.2.9:8085 و محلی erp-dev-frappe) — یک لحظه TS-2026-00002 محلی حذف و با نام دقیق بازگردانده شد (rollup تأیید: TASK-2026-00001 3000/2468/2/1) | 7c1bc7c8 |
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

## به‌روزرسانی SMO-M63 (۱۴۰۵/۰۸/۲۲) — همه‌ی کار بی‌prod تمام است

| # | وضعیت | کامیت |
|---|---|---|
| ۱۹-ابزار | ✅ impl-verify: claim --task/add-session روی دفتر آزمایشی (`ATLAS_LEDGER_DIR`) Comment گذاشتند؛ بی --task تماس ERP نیست؛ کامنت‌ها و /tmp کارگر پاک شد | 7c1bc7c8 |
| ۱۷ سند | ✅ `CARD-17-PROD-REQUEST.md` ⇒ PMO ⇒ CORE-M80. prod = `smo-prod-16` (c12388e7)، deploy ی بعدی `smo-prod-17` فقط با migration ی pm_manager. CORE-M80 گام ۰–۱ را کرد (3019 ⇒ 27a1509e، تگ `core-m80-before-card17`). **گام ۲+ منتظر تأیید سعید در چت CORE-M80** | 27a1509e، 9c9b9c52 |
| ۲۰ | ✅ 3019: OWNER (ترتیب آیکون، تیک مدیریت پروژه‌ها) و منشی آزمایشی (پروژه با مشتری combobox، تسک، واگذاری، ثبت ساعت، مشتری‌ها) سبز؛ داده‌ی آزمایشی ERP dev پاک شد | 7da4e870، fbcd06ac |
| 20b | ✅ fixture ی dev: `09120000002`/`atlas1234` = MEMBER + pmManager (DEV_LOGIN.md) | c573b852 |
| ۲۱ | ✅ §۵ مرحله‌ی ۳: add-session ⇒ Timesheet ی submit‌شده روی Task لینک‌شده (فعالیت «توسعه»، idempotent؛ اثر جانبی: Task ⇒ Working) | 28fc58ab |
| ۲۲ | ✅ §۵ مرحله‌ی ۴: خط ERP task در impl-handoff، MANAGER_CARD، IMPLEMENTATION_MANAGEMENT | 6992fbb7، 35af9618 |

**کار جانشین (فقط پس از اجرای کارت ۱۷ با تأیید سعید):** (۱) پذیرش گام‌های ۵ و ۶ (فهرست adopt و شمار import را به سعید بده). (۲) گام ۷: ledger به prod ⇒ `task-find` بسنج. (۳) درخواست PMO ردیف ۳۱: در prod پروژه‌ی «زیرساخت/بنیاد» (اگر نیست) + Task برای سعید «بازدید حضوری بنیاد: تعویض هارد sda ی pve3 (WD-WCC6Y0PCAZF3، ۱TB) و ری‌بوت pve3 برای کرنل تازه» — عدد ۱ هارد + ۱ ری‌بوت، مهلت = بازدید بعدی (سعید)، خروجی: health ی harekat پس از ری‌بوت 200، چک‌لیست: open-issues.md ی مسجد هوشمند «بازدید حضوری». (۴) TASK_MANAGEMENT §۵ مرحله‌ی ۶ (سنجش هزینه‌ی توکن API در عمل). ask.py با تکه‌کردن خودکار اصلاح شد (aatilis_ops b04568e) — برای متن بلند بعدی امتحان شود.

## بستن کارت ۱۷ (SMO-M63، ۱۴۰۵/۰۸/۲۴)

- CORE-M80 کارت ۱۷ را روی prod اجرا کرد (`smo-prod-17`؛ ledger ⇒ ERP prod با کاربر سرویس `atlas-manager@aatilis.ir`؛ کامیت‌ها در ردیف CORE-M80 ی دفتر). SMO سنجید: `ledger.sh task-find --app smart-org` تسک‌های prod (TASK-2026-004xx) را نشان می‌دهد.
- ردیف ۳۱ PMO: پروژه‌ی «زیرساخت/بنیاد» (`پروژه-0045`، در workspace ی aatilis) + `TASK-2026-00465` «بازدید حضوری بنیاد: تعویض هارد sda ی pve3 … و ری‌بوت» واگذارشده به کاربر پنل سعید؛ مهلت خالی تا سعید تاریخ بازدید را بدهد.
- تله: `atlas_unit` روی Task فیلد select ی واحد سازمانی است (`INFRASTRUCTURE`، `TECH`، …)، نه واحد شمارش. عدد و واحد شمارش را در `description`/`atlas_expected_output` بنویس. نام‌گذاری Project روی prod `پروژه-NNNN` است، نه `PROJ-`.
- **مانده‌ی فاز ۲ برای جانشین (ایستگاه saeed):** TASK_MANAGEMENT §۵ مرحله‌ی ۶ (سنجش هزینه‌ی توکن فراخوانی ERP از داخل نوبت)؛ پذیرش سعید روی پنل prod (منشی sec01 ⇒ پروژه/تسک/واگذاری)؛ از این پس `claim --task <TASK-…>` برای نوبت‌های SMO.

## کار اول جانشین (SMO-M60 ⇒ انجام شد)
1. تست مانده‌ی کارت ۱۹-ابزار (بالا) با `impl-verify`.
2. نوشتن `CARD-17-PROD-REQUEST.md` از جدول بالا ⇒ PMO ⇒ CORE-M80.
3. پس از sync ی 3019: کارت ۲۰ با `impl-tester` (منشی: آیکون ⇒ پروژه ⇒ مشتری از combobox ⇒ تسک ⇒ واگذاری؛ مشتری‌ها؛ ledger task-find).
4. مرحله‌های بعدی TASK_MANAGEMENT §۵ (Timesheet از ledger، قالب HANDOFF با لینک Task).

## SMO-M65 (۱۴۰۵/۰۸/۲۳، ایستگاه saeed) — ERP task: `TASK-2026-00466` (PROJ-0011)

- گام ۵/۶ کارت ۱۷ خلاصه شد (خروجی‌ها: `~/backups/smart-org/card17-*.txt`): ۴۲ پروژه adopt (پروژه-0001…0043 بی 0014)، بار دوم ۰؛ ۲۲۱ Task در ۱۳ Project ی `PROJ-0001…0013`، بار دوم ۰. 🪤 کیفیت استخراج کارت ۱۸ پایین است: عنوان‌هایی مثل «بیشتر»، «Before any host pnpm»، «The actual page copy» (تکه‌جمله از ROADMAP/HANDOFF). پاک‌سازی/ادغام با سعید.
- `TASK-2026-00465` به‌روز شد: + ری‌بوت pve2 و بررسی crash های pve2؛ عدد ۱ هارد + ۲ ری‌بوت؛ مهلت هنوز خالی (تاریخ بازدید از سعید).
- §۵ مرحله‌ی ۶ ✅ (`TOKEN_ECONOMY.md` §۸-ب). 🪤 Comment ی `claim --task` روی prod ۴۰۳ بود ⇒ `ledger.sh` به `add_comment` رفت؛ `ERPNEXT_USER` به `~/.config/atlas/erpnext.env` اضافه شد.
- **مانده:** پذیرش سعید روی پنل prod (sec01 ⇒ پروژه/تسک/واگذاری)؛ Timesheet ی `add-session` روی prod هنوز سنجیده نشده (بستن همین نوبت اولین بار است).
