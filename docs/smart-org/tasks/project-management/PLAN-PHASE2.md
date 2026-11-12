# فاز ۲ — پروژه‌ها: منشی، منو، select از ERP، داده‌ی قبلی، تسک‌های اطلس (SMO-M60)

> ۱۴۰۵/۰۸/۲۱ · دستور مستقیم سعید از راه PMO-M40 (۷ بند). فاز ۱ = `PLAN.md` + `HANDOFF.md` (کارت ۱۱ روی prod اجرا شد، پذیرش با سعید).
> قاعده: کد را کارگر `impl-*` می‌نویسد، مدیر نه. تغییر prod فقط با تأیید مستقیم سعید در چت CORE. کار مکانیکی متنی ⇒ Ollama (`tools/ollama-stations/ask.py`).

## یافته‌های پایه (پیشاهنگ SMO-M60)

| قلم | واقعیت |
|---|---|
| منشی (sec01) | نقش جدا ندارد؛ Membership با `MEMBER` و عنوان «کارشناس فروش و پشتیبانی». در PM فقط می‌بیند، ساعت ثبت می‌کند و وضعیت تسک خودش را عوض می‌کند. `canManage` = `OWNER/ADMIN/MANAGER` (`lib/pm/guard.ts:16,99`) |
| منوی کناری | demo4: ستون آیکون `components/layouts/sidebar/icon-nav.tsx` (`TOP_ITEMS`، **بی فیلتر نقش**) + ستون دوم `SidebarSecondary` (`sidebar.tsx:248`) که زیرمجموعه‌ها را از `config/menu.ts` می‌گیرد. خانه‌ی دوم ستون آیکون = «مدیرها» ⇒ `/dashboard/chat`؛ خانه‌ی چهارم «چت» فقط «به‌زودی» است. «پروژه‌ها» در ستون آیکون نیست |
| فیلدهای متنی | مشتری (`new-project-sheet.tsx:104`)، تسک والد (`task-sheet.tsx:309`)، کد نوبت (`:294`)؛ مسئول یک Select ساده بی جستجو (`assign-dialog.tsx:122`)؛ نوع فعالیت وقتی فهرست خالی است به متن برمی‌گردد (`components/pm/log-hours-dialog.tsx:196`). در `@atlas/ui` فقط `Command`/`Popover` هست، Combobox ی async نیست؛ الگوی موجود: `meetings/_components/new-meeting-sheet.tsx:299` |
| داده‌ی قبلی | فهرست پروژه فقط `atlas_workspace_id = ws` را نشان می‌دهد ⇒ پروژه‌های قدیمی Desk ی `erp.aatilis.ir` پنهان‌اند. هیچ کدی Customer را فهرست نمی‌کند (prod ۳۱ مشتری دارد؛ dev صفر) |

## تصمیم‌ها

| # | بند سعید | تصمیم |
|---|---|---|
| ت۱ | ۱ و ۴: منشی همه‌ی کارهای پروژه | دسترسی PM **جدا از نقش workspace**: ستون تازه‌ی `Membership.pmManager Boolean @default(false)`؛ `canManage = MANAGE_ROLES ∨ pmManager`؛ تأمین ERP برای `pmManager` نقش `Projects Manager` هم می‌دهد. روشن‌کردن برای sec01 با یک اسکریپت/تیک در صفحه‌ی کاربران (OWNER). نقش workspace ی منشی **عوض نمی‌شود** (بقیه‌ی پنل برایش باز نمی‌شود) |
| ت۲ | ۲: آیکون بزرگ | ستون آیکون نقش‌محور می‌شود (`roles` مثل `menu.ts`)؛ «پروژه‌ها» (آیکون `notepad`) در **خانه‌ی دوم** (جای فعلی «مدیرها»)؛ «مدیرها/چت» به خانه‌ی «چت» ی به‌زودی می‌رود. زیرمجموعه‌ها (پروژه‌ها، تسک‌های من، ساعت‌های من، مشتری‌ها، داشبورد پروژه) از `menu.ts` در ستون دوم. منشی ستون آیکون را با پروژه می‌بیند |
| ت۳ | ۳: select با جستجو | یک `AsyncCombobox` عمومی در `packages/core/ui` (Popover + Command، `loadOptions(q)`، debounce، تک/چند انتخابی) — یک بار در core. سمت اپ یک مسیر `GET /api/pm/lookup?doctype=&q=` با فهرست سفید (Customer، Project، Task، User ی قابل‌واگذاری، Activity Type) و فیلتر workspace. همه‌ی فیلدهای جدول بالا به آن می‌روند |
| ت۴ | ۵: داده‌ی قبلی | (الف) مشتری‌ها مستقیم از ERP خوانده می‌شوند (lookup + صفحه‌ی فهرست مشتری فقط‌خواندنی). (ب) اسکریپت `adopt-erp-projects.ts` پروژه‌های بی `atlas_workspace_id` را با `--dry-run` فهرست و سپس به workspace ی آتیلیس نسبت می‌دهد — اجرای prod با CORE + سعید. (ج) dev: CORE یک export فقط‌خواندنی Customer/Project از prod می‌دهد و روی dev وارد می‌شود |
| ت۵ | ۶: تسک‌های اطلس | ERP منبع حقیقت تسک‌های پلتفرم: برای هر اپ اطلس یک Project (`atlas_app`=کد اپ از `apps.tsv`)؛ کارت‌های باز ROADMAP/TASKS/task pack ها ⇒ Task با `atlas_session_code` و شرح غنی در `description` (Text Editor ی ERPNext). استخراج مکانیکی با Ollama ⇒ JSON ⇒ بازبینی ⇒ import idempotent. سپس ابزارها: `ledger.sh claim --task <ERP Task>` و `add-session` ⇒ Timesheet/Comment روی همان Task؛ HANDOFF به Task لینک می‌دهد. سند `docs/core/ops/TASK_MANAGEMENT.md` جمع‌بندی و جایگزینی مرحله‌ای |
| ت۶ | ۷: سقف | هر موج حداکثر ۲ کارگر موازی، sonnet برای feature، haiku/Ollama برای مکانیکی؛ دروازه‌ی جانشین در ~۱۵۰k |

## کارت‌ها و مراحل

| مرحله | # | کارت | مالک مسیر | کارگر | پذیرش |
|---|---|---|---|---|---|
| **۱ (موج الف، موازی)** | ۱۲ | `Membership.pmManager` + migration + `canManage` + نقش ERP + تیک در ویرایش کاربر | `packages/core/database/prisma/smart-org/**`، `lib/pm/{guard,provision-user}.ts`، `app/dashboard/users/**`، `app/api/users/[id]/**` | impl-build | tsc؛ روی dev برای sec01 ⇒ ساخت پروژه/تسک/واگذاری 200 (قبلاً 403) |
| | ۱۳ | ستون آیکون نقش‌محور + «پروژه‌ها» در خانه‌ی دوم + زیرمنو | `components/layouts/sidebar/**`، `config/menu.ts` | impl-feature | tsc؛ OWNER و MEMBER هر دو آیکون پروژه را در خانه‌ی دوم می‌بینند، چت در خانه‌ی چهارم |
| **۲ (موج ب)** | ۱۴ | `AsyncCombobox` در `@atlas/ui` + `/api/pm/lookup` | `packages/core/ui/components/common/async-combobox.tsx`، `app/api/pm/lookup/**`، `lib/pm/lookup.ts` | impl-feature | tsc؛ lookup ی Customer/Task/User روی dev آرایه برمی‌گرداند؛ doctype بیرون از فهرست سفید ⇒ 400 |
| | ۱۵ | فرم‌ها به combobox: مشتری، تسک والد، مسئول، نوع فعالیت، پروژه در ثبت ساعت | `app/dashboard/projects/**`، `components/pm/**` | impl-feature (پس از ۱۴) | tsc؛ هیچ فیلد متنی «باید-select» نماند |
| **۳** | ۱۶ | صفحه‌ی «مشتری‌ها» (فقط‌خواندنی، DataGrid) + `adopt-erp-projects.ts` | `app/dashboard/projects/customers/**`، `scripts/pm/adopt-erp-projects.ts` | impl-feature | dev: پروژه‌ی بی‌فیلد ⇒ dry-run فهرست می‌کند، اجرای واقعی ⇒ در فهرست می‌آید |
| | ۱۷ | بسته‌ی CORE: export Customer/Project از prod ⇒ dev؛ adopt روی prod؛ deploy ی کارت‌های ۱۲–۱۶ (migration) | CORE | — | تأیید سعید در چت CORE |
| **۴** | ۱۸ | نقشه‌ی تسک‌های اطلس: Custom Field `atlas_app` + اسکریپت استخراج (Ollama) از ROADMAP/TASKS ⇒ `atlas-tasks.json` ⇒ import idempotent روی dev | `scripts/erpnext/{desired.mjs,import-atlas-tasks.mjs}` | impl-build | dev: هر اپ یک Project؛ اجرای دوم 0 changes |
| | ۱۹ | ابزارها: `ledger.sh` و HANDOFF با Task ی ERP؛ سند `docs/core/ops/TASK_MANAGEMENT.md` (جمع اسناد + جایگزینی مرحله‌ای کارتابل/ROADMAP) | `scripts/ops/**`، `docs/core/ops/**` | impl-build + doc-writer | `ledger.sh claim --task` روی dev Comment می‌گذارد |
| **۵** | ۲۰ | تست مرورگر یک‌باره روی 3019 (منشی: آیکون ⇒ پروژه ⇒ مشتری از combobox ⇒ تسک ⇒ واگذاری) | `docs/smart-org/testing/**` | impl-tester | جریان سبز |

ترتیب: ۱۲+۱۳ ⇒ ۱۴ ⇒ ۱۵+۱۶ ⇒ ۱۷ (CORE) ⇒ ۱۸ ⇒ ۱۹ ⇒ ۲۰. هر مرحله با گزارش ≤۵ سطری به PMO.

## پرسش باز (بی‌مسدودکننده؛ پیش‌فرض اجرا می‌شود)

1. «جایگاه چت‌ها در منوی مدیرها» = خانه‌ی دوم ستون آیکون (پیش‌فرض) — اگر منظور سعید منوی جدا برای مدیرها بود، فقط کارت ۱۳ عوض می‌شود.
2. کارتابل PMO تا پایان مرحله‌ی ۴ موازی می‌ماند؛ حذفش تصمیم جدای سعید (پرسش ۴ ی فاز ۱).
