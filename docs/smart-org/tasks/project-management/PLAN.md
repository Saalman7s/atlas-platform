# برنامه — مدیریت پروژه با بک‌اند ERPNext و فرانت Metronic

> **SMO-M40** · ۱۴۰۵/۰۸/۱۹ · دستور سعید (از راه PMO-M37): «مدیریت پروژه را با بک‌اند ERPNext و فرانت Metronic بیاور؛ برنامه‌اش را بچین».
> **این سند فقط برنامه است.** هیچ نصب، سایت تازه یا تغییری روی ERPNext در حال سرویس، و هیچ production، پیش از تأیید سعید انجام نمی‌شود (§۷ پرسش‌ها).
> مرجع‌ها: `docs/smart-org/PLAN.md` (ت۱۵، ت۱۶، ت۲۸)، `AGENTS.md`، `docs/core/playbook/NEW_APP.md`، `docs/core/AGENT_TEMPLATE.md`،
> `aatilis_ops/اسناد/فنی/سرور دفتر/docs/02-services/svc-گیتیا-و-erpnext.md` و `HANDOFF.md` همان پوشه (CORE-M71).

## ۰. یافته‌ای که برنامه را عوض کرد

**ERPNext همین الان داریم و نصب تازه لازم نیست.** `erpnext-full:v16` (۹ کانتینر: db، redis-cache، redis-queue، backend، websocket،
queue-short، queue-long، scheduler، frontend) روی **CT 100 `svc`** ی سرور دفتر (`192.168.2.9:8084`، سایت `erp.aatilis.ir`) بالاست،
تست کاربردی شده (Customer ۳۱، Item ۴۸، Sales Order ۱۸، User ۱۱) و ماژول **Projects** (Project، Task، Timesheet، Activity Type) جزو خود
ERPNext است. مصرف فعلی ~۱–۱٫۵G در سقف ۸G همان CT. پس بند ۳ ی دستور («۲–۴G تازه، کجا؟») عملاً به «هیچ رم تازه، روی همان نصب» تبدیل
می‌شود. smart-org (dev روی 3019 و prod روی 3029) هر دو در **CT 103 همان میزبان**اند ⇒ تماس روی LAN، بی وابستگی به اینترنت (ت۱۲).

## ۱. هدف و کاربر

| قلم | تصمیم | وضعیت |
|---|---|---|
| مسئله | امروز پروژه‌ها در سه جای ناهمگام‌اند: کارتابل مارک‌داون PMO (`aatilis_ops/سازمان/PMO-دفتر-مدیریت-پروژه/کارتابل.md`)، دفتر نوبت‌ها (`docs/core/ops/ledger/sessions.jsonl`) و پیام‌ها. هیچ‌جا «پروژه ← تسک ← مسئول ← مهلت ← ساعت/هزینه» یک‌جا دیده نمی‌شود | واقعیت |
| کاربر فاز ۱ (پیشنهاد) | **خود آتیلیس**: سعید، کارمندها (staff-access)، و PMO/مدیرهای agent به‌عنوان «مسئول» تسک | ❓ پرسش ۱ |
| کاربر بعدی | مشتری‌ها (وارش، شریف…) هر کدام workspace ی خودشان در smart-org — **tenant، نه اپ**؛ سمت ERPNext هر مشتری **سایت Frappe جدا روی همان bench** (نه Company در سایت ما، تا داده‌ی مالی ما و مشتری قاطی نشود) | ❓ پرسش ۱ |
| «عدد و مهلت» | هر Task سه فیلد الزامی قالب هفتگی را دارد: **عدد هدف + مهلت + خروجی مشخص** (همان قاعده‌ی `Task` ی اسکیمای smart-org) — در ERPNext: `exp_end_date` + دو Custom Field ی `atlas_target_value`، `atlas_expected_output`؛ بی این سه، تسک «پیش‌نویس» می‌ماند و در گزارش شمرده نمی‌شود | تصمیم |
| رابطه با PMO و کارتابل | فاز ۱ **جایگزین کارتابل نیست**؛ هر Task فیلد `atlas_session_code` (مثل `SMO-M40`) دارد تا از کارتابل/دفتر به تسک و برعکس رسید. جایگزینی کارتابل پس از دو هفته استفاده‌ی واقعی تصمیم می‌شود | ❓ پرسش ۴ |
| ثبت زمان | فاز ۱: Timesheet دستی آدم‌ها. فاز ۲: ردیف‌های `sessions.jsonl` (دقیقه، `cost_usd`) به‌صورت Timesheet خودکار روی Task ی همان کد | ❓ پرسش ۳ |

## ۲. معماری

| لایه | تصمیم | دلیل |
|---|---|---|
| بک‌اند داده | **ERPNext = منبع حقیقت** Project/Task/Timesheet (ت۱۵ «منبع حقیقت = دیتابیس» نقض نمی‌شود؛ دیتابیس این‌جا MariaDB ی ERPNext است). Desk ی ERPNext برای کاربرها تبلیغ نمی‌شود؛ فقط ادمین | دستور سعید + ت۲۸ |
| فرانت | **بخشی از اپ موجود `apps/smart-org`** — مسیر `app/dashboard/projects/**` و یک ردیف در `config/menu.ts`. **اپ تازه ساخته نمی‌شود** (AGENTS.md: سطح تازه = بخش اپ موجود؛ NEW_APP.md لازم نیست) | مدیریت پروژه یکی از وظایف واحد `MANAGEMENT` است، workspace و نقش و منو از قبل این‌جاست |
| UI | Metronic upstream، بی طراحی نو: فهرست پروژه ← `metronic-tailwind-react-demos/.../public-profile/projects`؛ فهرست تسک + Sheet ی تسک تازه ← `metronic-tailwind-react-concepts/app/crm/tasks/{task-list,new-task-sheet}.tsx`؛ کانبان ← `concepts/app/todo/all-tasks/{task-column,task-card}.tsx` + `components/ui/kanban.tsx`؛ داشبورد عدد ← `concepts/app/crm/dashboard/tasks-overview.tsx`؛ جدول سمت‌سرور ← DataGrid ی AGENT_TEMPLATE. تاریخ شمسی با `@atlas/persian-date` | `AGENT_TEMPLATE.md`، ت۷ (موبایل Metronic) |
| کلاینت ERPNext | **`packages/core/erpnext` (`@atlas/erpnext`)** — کلاینت REST عمومی (`getList/getDoc/insert/update/callMethod` + خطا + timeout + زمان‌بندی retry)، بی دانستن «پروژه». نگاشت Project/Task در خود اپ (`apps/smart-org/lib/pm/**`) | ت۲۸: واحدهای خرید/انبار/تولید هم همین کلاینت را لازم دارند ⇒ یک بار در core (قاعده‌ی DRY). هیچ `@/*` در پکیج |
| احراز کاربر | ورود همان ورود فعلی smart-org (NextAuth + OTP، `apps/smart-org/lib/auth.ts`)؛ **«SSO ی core» به معنای پروتکل جدا وجود ندارد** و ساخته نمی‌شود — ERPNext کاربر را از smart-org می‌پذیرد، نه برعکس | ساده‌ترین مسیر درست |
| احراز Next ⇄ ERPNext | **کلید API ی per-user** (`Authorization: token <key>:<secret>`): برای هر Membership ی فعال یک User ی ERPNext (`System User`، نقش `Projects User`؛ PM ها `Projects Manager`) و جفت کلید ساخته می‌شود؛ secret رمز‌شده در جدول تازه‌ی `ErpUserLink` (با `apps/smart-org/lib/ai/crypto.ts` ی موجود). همه‌ی تماس‌ها **سمت سرور** (Route Handler/Server Action)؛ مرورگر هیچ‌وقت ERPNext را نمی‌بیند | `owner`/`modified_by` و مجوز ERPNext واقعی می‌مانند؛ کلید سرویس واحد ردپای ممیزی را از بین می‌برد |
| کلید سرویس | یک کاربر `atlas-provisioner` فقط برای ساخت کاربر/کلید و Custom Field — در env (`ERPNEXT_PROVISIONER_KEY/SECRET` ≥ ۳۲ کاراکتر) | جدا از کار روزانه |
| تغییر سمت ERPNext | **هیچ اپ Frappe ی سفارشی.** Custom Field، Webhook و Role با اسکریپت idempotent از REST (`scripts/erpnext/provision.mjs --site <url> --dry-run`) | `erpnext-full:v16` ایمیج دست‌ساز سعید است و هیچ‌جا pull نمی‌شود؛ اپ سفارشی یعنی بیلد دوباره‌ی آن — گران‌ترین ریسک ممکن |
| تازه‌سازی | Webhook ی ERPNext (`on_update` ی Task/Project/Timesheet) ⇒ `POST /api/erp/webhook` ی smart-org با امضای HMAC (`X-Frappe-Webhook-Signature`) ⇒ `Notification` ی موجود smart-org (تسک واگذارشده/مهلت نزدیک) و `revalidateTag`. صفحه‌ها با `fetch` + `next: { tags }` کش کوتاه | ت۲۵: اعلان تسک جلوتر از گزارش |
| workspace ↔ سایت | جدول تازه‌ی `ErpSiteLink (workspaceId, baseUrl, provisionerKeyEnc, …)` — یک workspace = یک سایت ERPNext. آتیلیس ⇒ `erp.aatilis.ir` | راه مشتری‌ها را بی بازنویسی باز می‌گذارد |
| `Task` ی موجود Prisma | **ساخته نمی‌شود و دست هم نمی‌خورد** در این کار؛ هیچ کدی امروز از آن نمی‌خواند (`grep db.task` خالی). حذف یا نگه‌داشتنش برای تسک‌های گره‌خورده به سند (ت۳) کارت جدا پس از فاز ۱ | دو سیستم تسک موازی ساخته نشود؛ migration بی‌دلیل هم نه |

## ۳. میزبانی و منابع

| محیط | تصمیم | رم تازه | چرا نه جای دیگر |
|---|---|---|---|
| dev | **سایت دوم روی همان bench ی CT 100**: `erp-dev.aatilis.local` (`bench new-site` + `install-app erpnext`)، با داده‌ی تست؛ smart-org 3019 به آن وصل | ~۲۰۰–۳۰۰M (یک دیتابیس MariaDB و کش؛ workerها مشترک) | LXC 103 (۲۲G، pressure بالا) جای پشته‌ی تازه ندارد؛ pve1 بنیاد ~۲٫۵G آزاد، ۴ crash در یک ماه، تأخیر تونل ۱۱۵–۲۷۰ms و mizban ی production رویش است |
| prod | **سایت موجود `erp.aatilis.ir`** (همان داده‌ی واقعی Customer ها ⇒ Project به Customer ی واقعی وصل می‌شود)؛ smart-org 3029 به آن | ۰ | همان دلیل؛ و یک ERP برای آتیلیس، نه دو |
| مشتری‌ها (بعد) | هر مشتری سایت Frappe جدا روی همان bench تا وقتی CT 100 زیر ۶G است؛ بالاتر ⇒ با CORE درباره‌ی CT جدا یا on-prem مشتری (ت۸) | ~۲۰۰–۳۰۰M هر سایت | — |
| هماهنگی | `bench new-site` و Custom Field روی CT 100 **کار CORE (مدیر — سرور دفتر)** است، نه SMO: کارت ۱ را SMO می‌نویسد و از راه PMO به CORE می‌دهد. پیش از آن: بکاپ `bench backup` سایت prod + snapshot ی ZFS ی `subvol-100-disk-0` | — | مرز `~/.claude/CLAUDE.md` «مرزها» |
| ریسک ۶ه | ERPNext پس از بوت `502` می‌دهد (`erpnext-502-watch` نصب است) ⇒ کلاینت `@atlas/erpnext` خطای 502/timeout را به «ERP در دسترس نیست» در UI تبدیل می‌کند، نه صفحه‌ی خراب | — | `HANDOFF.md` سرور دفتر §۶ه |

## ۴. مدل داده و API

### ۴.۱ DocTypeها (همه استاندارد ERPNext v16 — هیچ DocType تازه)

| DocType | فیلدهایی که می‌خوانیم/می‌نویسیم | Custom Field (با `provision.mjs`) |
|---|---|---|
| `Project` | `project_name`, `status`, `customer`, `expected_start_date`, `expected_end_date`, `percent_complete`, `estimated_costing`, `total_costing_amount` | `atlas_workspace_id` |
| `Task` | `subject`, `project`, `status`, `priority`, `exp_start_date`, `exp_end_date`, `expected_time`, `actual_time`, `progress`, `parent_task`, `depends_on`, `_assign` (ToDo) | `atlas_target_value`, `atlas_expected_output`, `atlas_session_code`, `atlas_unit` (Select با ۱۳ مقدار `OrgUnit`) |
| `Timesheet` + `Timesheet Detail` | `employee`/`user`, `time_logs[].{activity_type, from_time, hours, project, task, description}` | `atlas_source` (`manual` \| `ledger`) |
| `Activity Type` | «توسعه»، «طراحی»، «پشتیبانی»، «جلسه»، «agent» | — |
| `User`, `Employee` | ساخت/فعال‌سازی از Membership | `atlas_membership_id` روی User |
| `Webhook` | سه ردیف برای Project/Task/Timesheet | — |

### ۴.۲ جدول‌های تازه‌ی Prisma در smart-org (migration با `db:migrate:smart-org`)

| جدول | ستون‌ها |
|---|---|
| `ErpSiteLink` | `id`, `workspaceId @unique`, `baseUrl`, `provisionerKeyEnc`, `webhookSecretEnc`, `createdAt` |
| `ErpUserLink` | `id`, `membershipId @unique`, `erpUser` (ایمیل)، `apiKey`, `apiSecretEnc`, `provisionedAt`, `revokedAt?` |

### ۴.۳ مسیرهای API ی smart-org (سمت سرور، با گارد workspace و نقش موجود)

| مسیر | کار | فراخوان ERPNext |
|---|---|---|
| `GET /api/pm/projects` | فهرست + شمارش | `GET /api/resource/Project?fields=…&filters=[["atlas_workspace_id","=",ws]]` |
| `GET/POST/PATCH /api/pm/tasks` | فهرست/ساخت/ویرایش؛ تغییر وضعیت از کانبان | `/api/resource/Task` |
| `POST /api/pm/tasks/:id/assign` | واگذاری | `frappe.desk.form.assign_to.add` |
| `GET/POST /api/pm/timesheets` | ثبت/نمایش ساعت | `/api/resource/Timesheet` |
| `GET /api/pm/overview` | عددهای داشبورد (باز/دیرکرد/این هفته/ساعت) | `frappe.client.get_count` + `reportview.get` |
| `POST /api/erp/webhook` | دریافت تغییر، اعلان، revalidate | — (ورودی، با HMAC) |

## ۵. مراحل و کارت‌ها

> فرض: تأیید سعید ۱۴۰۵/۰۸/۲۰. هر مهلت روز کاری است و با تأخیر تأیید جابه‌جا می‌شود. کارت‌های پنل طبق قاعده فقط «پیاده‌سازی + tsc»؛ تست مرورگر **یک بار** در کارت ۱۰.

| # | کارت | مالک مسیر | کارگر | عدد | مهلت | تست پذیرش |
|---|---|---|---|---|---|---|
| ۰ | 🟢 دروازه‌ی سعید: پرسش‌های §۷ | — | — | ۴ جواب | ۰۸/۲۰ | جواب‌ها در کارتابل PMO |
| ۱ | سایت dev روی CT 100 + بکاپ/snapshot prod + کاربر `atlas-provisioner` | CORE (`aatilis_ops`) | CORE | ۱ سایت | ۰۸/۲۱ | `curl http://192.168.2.9:8084/api/method/ping -H 'Host: erp-dev.aatilis.local'` ⇒ `{"message":"pong"}`؛ `free -m` در CT 100 پیش/پس ثبت (< +۴۰۰M) |
| ۲ | `scripts/erpnext/provision.mjs` — Custom Field ها، Role، Activity Type، Webhook؛ idempotent، `--dry-run` | `scripts/erpnext/**` | impl-build | ۷ Custom Field، ۵ Activity Type، ۳ Webhook | ۰۸/۲۲ | دو اجرای پیاپی روی dev: دومی «0 changes»؛ `GET /api/resource/Custom Field?filters=[["fieldname","like","atlas_%"]]` ⇒ ۷ ردیف |
| ۳ | پکیج `@atlas/erpnext` (کلاینت REST، خطاها، timeout ۸s، retry برای 502) + `*.spec.ts` | `packages/core/erpnext/**` | impl-build | ۵ متد | ۰۸/۲۳ | spec با سرور fake سبز؛ یک اسکریپت `getList('Project')` روی dev ⇒ آرایه |
| ۴ | Prisma `ErpSiteLink`، `ErpUserLink` + migration | `packages/core/database/prisma/smart-org/**` | impl-build | ۲ جدول | ۰۸/۲۳ | `db:migrate:smart-org pm_erp_links` سبز؛ `db:generate:smart-org` و tsc سبز |
| ۵ | تأمین کاربر: Membership ⇒ User+Employee+کلید ERPNext، لغو با غیرفعال‌شدن عضو | `apps/smart-org/lib/pm/provision-user.ts`, `app/api/pm/provision/**` | impl-feature | — | ۰۸/۲۴ | برای کاربر fixture ی هر نقش: User در ERPNext با `atlas_membership_id` درست؛ غیرفعال‌سازی ⇒ کلید باطل (`401`) |
| ۶ | فهرست پروژه + جزئیات (تب: تسک‌ها، ساعت‌ها، اعضا) | `apps/smart-org/app/dashboard/projects/**`, `config/menu.ts` | impl-metronic | ۲ صفحه | ۰۸/۲۶ | tsc سبز؛ کپی از `public-profile/projects` با drift مستند |
| ۷ | تسک: فهرست DataGrid، Sheet ساخت/ویرایش (سه فیلد الزامی)، کانبان کشیدنی (وضعیت ⇒ PATCH)، واگذاری | `apps/smart-org/app/dashboard/projects/[id]/tasks/**`, `app/api/pm/tasks/**` | impl-metronic | ۳ نما | ۰۸/۲۸ | tsc سبز؛ تسک بی مهلت/عدد/خروجی ⇒ برچسب «پیش‌نویس» |
| ۸ | Timesheet: ثبت ساعت از روی تسک، «ساعت‌های من این هفته»؛ داشبورد عدد (باز، دیرکرد، تمام‌شده‌ی هفته، ساعت ثبت‌شده) | `app/dashboard/projects/{timesheets,overview}/**`, `app/api/pm/{timesheets,overview}/**` | impl-feature | ۴ عدد | ۰۹/۰۱ | tsc سبز؛ عدد داشبورد = `get_count` مستقیم روی dev |
| ۹ | Webhook ⇒ `/api/erp/webhook` (HMAC) ⇒ `Notification` + revalidate | `app/api/erp/webhook/**`, `lib/pm/notify.ts` | impl-feature | ۳ رویداد | ۰۹/۰۲ | امضای غلط ⇒ `401`؛ واگذاری تسک در Desk ⇒ اعلان در زنگوله‌ی smart-org < ۵s |
| ۱۰ | تست مرورگر یک‌باره روی 3019 + `testing/flows/pm.json` | `docs/smart-org/testing/**` | impl-tester | ۱ جریان | ۰۹/۰۳ | جریان: ورود ⇒ پروژه ⇒ تسک با سه فیلد ⇒ کانبان ⇒ ثبت ۲ ساعت ⇒ عدد داشبورد +۱ و +۲h ⇒ اعلان |
| ۱۱ | 🟢 دروازه‌ی سعید: prod (`provision.mjs` روی `erp.aatilis.ir` پس از بکاپ، deploy ی smart-org 3029) | CORE + SMO | — | — | ۰۹/۰۴ | سعید روی `smart.aatilis.ir` یک پروژه‌ی واقعی می‌سازد |
| ۱۲ | (فاز ۲، پس از پرسش ۳) ledger ⇒ Timesheet خودکار با `atlas_source=ledger` | `scripts/ops/ledger-to-erp.py` + یونیت systemd | impl-build | — | پس از ۲ هفته استفاده | ردیف‌های ۷ روز اخیر `sessions.jsonl` = مجموع ساعت Task های همان کد |

موج‌ها: **الف** ۲+۳+۴ موازی (پس از ۱) · **ب** ۵ · **ج** ۶+۷+۸ (سه مالک مسیر جدا) · **د** ۹ · **ه** ۱۰. هر موج ≥۲ کارت با `wave-runner`.

## ۵.۱ یافته‌های زنده‌ی SMO-M42 (۱۴۰۵/۰۸/۲۰، روی `http://192.168.2.9:8085`) — بر §۲–۵ مقدم‌اند

- dev URL پایه = `http://192.168.2.9:8085` (frontend دوم، بی Host)؛ IP ی CT 100 = `192.168.2.9`، CT 103 (smart-org) = `192.168.2.11`.
- setup wizard سایت dev ناتمام بود ⇒ با REST تمام شد (Company `Aatilis Dev`، IRR، Asia/Tehran، سال مالی ۲۰۲۶-۰۳-۲۱).
- v16: فقط `Projects User` روی `Task` مجوز دارد ⇒ PM ها هر دو نقش؛ provisioner هم `Projects User` گرفت.
- **Employee ساخته نمی‌شود**؛ Timesheet بی employee ساخته می‌شود ولی submittable است ⇒ ثبت ساعت = insert + submit (رول‌آپ `actual_time`).
- `Project.company` از Global Defaults پر می‌شود؛ `Task.completed_on` با `Completed` الزامی.
- `public-profile/projects` ی React در vendor نیست ⇒ منبع `crm/companies` + `crm/company` (کارت ۶). کانبان ⇒ `@dnd-kit` با پین etebar.
- Webhook: امضا `base64(HMAC-SHA256)` زنده تأیید شد؛ گیرنده `/api/public/erp-webhook` (proxy فقط `/api/public` را بی سشن رد می‌کند)؛
  اعلان واگذاری از `ToDo/after_insert`؛ Webhook ی Timesheet در فاز ۱ نه؛ `revalidateTag` نه (صفحه‌ها `force-dynamic`).
- باز: «مهلت نزدیک» زمان‌بندی‌شده است نه رویداد ⇒ کارت جدا (systemd) پس از فاز ۱.
- prod (کارت ۱۱): `@atlas/erpnext` از `dist/` مصرف می‌شود ⇒ Dockerfile ی smart-org باید آن را build کند.

## ۶. ریسک‌ها

| ریسک | احتمال/اثر | کاهش |
|---|---|---|
| خراب‌شدن ERPNext در حال سرویس با `new-site` یا Custom Field | کم / زیاد (تنها نسخه‌ی در حال سرویس) | کارت ۱ با CORE، بکاپ `bench` + snapshot پیش از هر تغییر؛ Custom Field فقط روی dev تا کارت ۱۱ |
| ایمیج `erpnext-full:v16` قابل pull نیست | قطعی / زیاد اگر بیلد لازم شود | **هیچ اپ Frappe سفارشی**؛ فقط REST |
| رم میزبان ۳۲G (DDR5، ۲ اسلات خالی) | متوسط / متوسط | فقط ~۳۰۰M تازه؛ سنجش `free -m` در کارت ۱؛ اگر CT 100 > ۶G ⇒ توقف و CORE |
| ۵۰۲ ی ERPNext پس از بوت (۶ه) | زیاد / کم | ناظر موجود + پیام «ERP در دسترس نیست» در UI |
| دو منبع تسک (Prisma `Task` و ERPNext) | متوسط / متوسط | `Task` ی Prisma در این کار استفاده نمی‌شود؛ تصمیم حذف جدا |
| نشت secret کاربرها | کم / زیاد | رمز با `lib/ai/crypto.ts`، فقط سرور، لغو با غیرفعال‌شدن عضو |
| کاربر دوباره سراغ Desk برود و دو UI موازی شود | متوسط / کم | Desk فقط ادمین؛ همه‌ی کار روزمره در smart-org |
| مبهم‌بودن کاربر/هدف | — | §۷ پرسش ۱ پیش از کارت ۱ |

## ۷. پرسش‌ها برای سعید (از راه PMO، یک‌جا)

1. **کاربر فاز ۱:** فقط پروژه‌های داخلی آتیلیس (سعید، کارمندها، PMO/مدیرهای agent به‌عنوان مسئول)، و مشتری‌ها بعداً هر کدام workspace + سایت ERPNext جدا؟ — *پیشنهاد: بله.*
2. **میزبان:** نصب تازه نه؛ dev = سایت دوم روی همان ERPNext ی CT 100 (~۳۰۰M)، prod = همان `erp.aatilis.ir` (Project به Customer ی واقعی)، کار سمت CT 100 با CORE پس از بکاپ؟ — *پیشنهاد: بله.*
3. **ثبت زمان:** فاز ۱ ساعت دستی آدم‌ها؛ فاز ۲ ردیف‌های دفتر نوبت‌ها (دقیقه و دلار هر سشن agent) خودکار Timesheet شوند؟ — *پیشنهاد: بله، فاز ۲ پس از دو هفته.*
4. **کارتابل PMO:** فعلاً فقط با کد نوبت به تسک پیوند بخورد و جایگزینش نشود؛ تصمیم جایگزینی پس از دو هفته استفاده؟ — *پیشنهاد: بله.*
