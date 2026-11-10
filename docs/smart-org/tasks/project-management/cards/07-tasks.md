# کارت ۷ — تسک: فهرست DataGrid، Sheet ساخت/ویرایش، کانبان، واگذاری

> SMO-M42 · موج ج (موازی با ۶ و ۸) · کارگر impl-metronic · برنامه: `../PLAN.md` §۲، §۴.۳
> **پیش‌نیاز:** کارت ۵ فرود آمده (`lib/pm/erp-site.ts`، `@atlas/erpnext` در `apps/smart-org/package.json`، ردیف `ErpSiteLink` روی dev).
> لایه‌ی مشترک `lib/pm/{types,guard,company,projects}.ts` و `components/pm/erp-unavailable.tsx` مالِ **کارت ۶** است: فقط import کن،
> ویرایش نکن. امضاها در `./06-projects-pages.md` §«قرارداد لایه‌ی مشترک». اگر کارت ۶ هنوز فرود نیامده و `lib/pm/types.ts` نیست،
> فایل‌های خودت را بنویس و در گزارش بگو که `tsc` تا فرود ۶ نمی‌تواند سبز شود — **کپی‌ی موازی از آن تایپ‌ها نساز**.

## مالک مسیر (بی همپوشانی)
`apps/smart-org/app/dashboard/projects/[id]/tasks/**` · `apps/smart-org/app/api/pm/tasks/**` · `apps/smart-org/lib/pm/tasks.ts` ·
و فقط سه ردیف `@dnd-kit/*` در `apps/smart-org/package.json` + `pnpm-lock.yaml`.
به `config/menu.ts` (کارت ۶)، `projects/page.tsx`، `[id]/{layout,page}.tsx`، `projects/{overview,timesheets}/**` (کارت ۸) دست نزن.

## وابستگی که مقصد ندارد (مهم‌ترین تله‌ی این کارت)
`@atlas/ui` کانبان **ندارد** (سنجیده: `packages/core/ui/index.ts`). منبع کانبان در vendor به `@dnd-kit` وابسته است و smart-org
هیچ `@dnd-kit` ای ندارد. پس:
- این سه را به `apps/smart-org/package.json` اضافه کن، **با همان پین‌های موجود مخزن** (`apps/etebar/package.json` و `apps/payroll/package.json`):
  `"@dnd-kit/core": "6.3.1"`, `"@dnd-kit/sortable": "10.0.0"`, `"@dnd-kit/utilities": "3.2.2"` — نسخه‌ی تازه‌تر نگیر.
- `pnpm install` را **روی میزبان** بزن، نه داخل کانتینر (قاعده‌ی مخزن)؛ lockfile فقط همین ردیف‌ها تغییر کند.
- `vendor/metronic/metronic-tailwind-react-concepts/components/ui/kanban.tsx` (۶۴۲ سطر) را به
  `app/dashboard/projects/[id]/tasks/_components/kanban.tsx` **کپی** کن (vendor هرگز ویرایش نمی‌شود)، import های `@/components/ui/*` را به
  `@atlas/ui` و `@/lib/utils` را به الگوی همین اپ برگردان.

## وضع زنده (سنجیده‌ی SMO-M42 روی dev `http://192.168.2.9:8085`)
- `Task` فقط `subject` را الزامی دارد (`getdoctype` سنجیده شد). `project` اختیاری است ولی ما همیشه می‌فرستیم؛ `company` را سرور پر می‌کند.
- ⚠️ `completed_on` با `mandatory_depends_on: 'eval: doc.status == "Completed"'` ⇒ در PATCH ی وضعیت به `Completed` باید `completed_on`
  (تاریخ امروز) را هم بفرستی، وگرنه `ValidationError`.
- پیش‌فرض‌های سرور که در فرم باید **صریح** انتخاب شوند: `priority='Low'`، `atlas_unit='MANAGEMENT'` (در پاسخ insert سنجیده شد).
- ⚠️ ثبت Timesheet ی submit‌شده روی تسک، `status` را خودکار `Open ⇒ Working` می‌کند و `act_start_date`/`actual_time` را ست می‌کند (سنجیده).
  پس کانبان نباید وضعیت را حالتِ محلی نگه دارد: بعد از هر PATCH، ردیف را از سرور دوباره بخوان.
- واگذاری (سنجیده): `POST /api/method/frappe.desk.form.assign_to.add` با `{doctype:"Task", name, assign_to:["<email>"], description}`
  ⇒ `{"message":[{"owner":"…","name":"<ToDo id>"}]}`. حذف: `assign_to.remove` با `{doctype, name, assign_to:"<email>"}` (**رشته**، نه آرایه).
- ⚠️ `assign_to.add` **webhook ی `on_update` ی Task را آتش نمی‌زند** (زنده سنجیده شد) — اعلانِ واگذاری کار کارت ۹ از راه `ToDo` است؛ کار تو نیست.
- فهرست کاربرهای قابل‌واگذاری = `ErpUserLink` های فعال همان workspace (ایمیل ERPNext)، نه `GET /api/resource/User`.
- در v16 فقط نقش `Projects User` روی `Task` مجوز دارد (کارت ۵) — کاربر بی آن `ErpAuthError` می‌گیرد ⇒ پیام فارسی، نه ۵۰۰.

## منبع کپی (سنجیده‌شده، همه در `vendor/metronic/metronic-tailwind-react-concepts/`)
- فهرست + فیلتر + اکشن ردیف: `app/crm/tasks/{page.tsx,page-header.tsx,task-list.tsx}` (task-list ۹۹۲ سطر، DataGrid).
- Sheet ی ساخت/ویرایش: `app/crm/tasks/new-task-sheet.tsx` (۷۰۰ سطر).
- کانبان: `components/ui/kanban.tsx` + `app/todo/all-tasks/{page.tsx,task-column.tsx,task-card.tsx}`.
- الگوی درون‌مخزنی (اولویت بر مترونیک): `apps/smart-org/app/dashboard/users/_components/users-table.tsx` (DataGrid + react-query + دیالوگ)،
  `apps/smart-org/app/dashboard/users/_hooks.ts` (الگوی hook/mutation/toast). تاریخ‌ها: `toJalali` و برای ورودی مهلت `JalaliDatePicker` از
  `@atlas/persian-date`. صفحه با `PageShell`، `export const dynamic = 'force-dynamic'`، بی هیچ `revalidateTag`.

## کار
1. `lib/pm/tasks.ts` — `listTasks(ctx, {project?, status?, assignedToMe?, search?, page, pageSize})`، `getTask`, `createTask`, `updateTask`,
   `setTaskStatus(ctx, name, status)` (اگر `Completed` ⇒ `completed_on` امروز)، `assignTask(ctx, name, erpUser)`، `unassignTask`.
   همه با کلاینت per-user و فیلتر پروژه‌ی همان workspace. تایپ‌ها از `lib/pm/types.ts`.
2. `app/api/pm/tasks/route.ts` (`GET`/`POST`)، `app/api/pm/tasks/[name]/route.ts` (`PATCH`)،
   `app/api/pm/tasks/[name]/assign/route.ts` (`POST` افزودن، `DELETE` حذف). خطاها از `pmErrorResponse`.
3. فهرست: `app/dashboard/projects/[id]/tasks/page.tsx` + `_components/task-list.tsx` — ستون‌ها: موضوع، وضعیت (Badge فارسی)، اولویت،
   مهلت شمسی، ساعت برآورد/واقعی، مسئول‌ها، و اکشن‌های «ویرایش»، «واگذاری»، و «ثبت ساعت» که فقط **لینک** می‌دهد به
   `/dashboard/projects/timesheets?task=<name>` (صفحه‌ی کارت ۸؛ هیچ کامپوننت مشترکی با آن کارت نساز).
4. Sheet ی ساخت/ویرایش: سه فیلد قالب هفتگی الزامی در **فرم**: `exp_end_date`، `atlas_target_value`، `atlas_expected_output`؛ به‌علاوه
   `atlas_session_code`، `atlas_unit`، `priority`، `expected_time`، `parent_task`. ذخیره‌ی بی این سه مجاز است (ERP الزام نمی‌کند) ولی
   ردیف برچسب **«پیش‌نویس»** می‌گیرد — با `isDraftTask` ی کارت ۶، نه قاعده‌ی خودت.
5. کانبان `_components/task-board.tsx`: ستون‌ها `Open / Working / Pending Review / Completed`؛ کشیدن ⇒ `PATCH` ⇒ بازخوانی ردیف؛ شکست ⇒
   برگرداندن کارت + toast فارسی. دو نما (فهرست/کانبان) با `Tabs` ی `@atlas/ui` در همان صفحه.

## پذیرش (خودت اجرا کن، خروجی در گزارش)
- `node_modules/.bin/tsc --noEmit -p apps/smart-org` سبز (`next build` نزن).
- با اسکریپت موقت روی dev (کامیت نشود، در پایان پاک‌سازی کن): `createTask` با سه فیلد ⇒ `isDraftTask=false`؛ بی مهلت ⇒ `true`؛
  `setTaskStatus(...,'Completed')` ⇒ ۲۰۰ و `completed_on` پر؛ `assignTask` ⇒ `_assign` شامل آن ایمیل؛ `unassignTask` ⇒ خالی.
- `pnpm-lock.yaml` فقط سه ردیف `@dnd-kit` را افزوده باشد (`git diff --stat` در گزارش).
- **تست مرورگر نه** (کارت ۱۰) — کشیدن کانبان را سعید روی 3019 می‌سنجد؛ در گزارش بنویس کدام بخش دیده نشده است.

## کامیت
`git add apps/smart-org/app/dashboard/projects/\[id\]/tasks apps/smart-org/app/api/pm/tasks apps/smart-org/lib/pm/tasks.ts apps/smart-org/package.json pnpm-lock.yaml`
⇒ `feat(smart-org): PM task list, sheet, kanban and assignment (SMO-M42 card 7)`. `git status` تازه؛ هیچ فایل کارت ۶/۸ stage نشود.
