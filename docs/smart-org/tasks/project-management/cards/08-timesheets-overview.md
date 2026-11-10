# کارت ۸ — ثبت ساعت (Timesheet) و داشبورد عددی مدیریت پروژه

> SMO-M42 · موج ج (موازی با ۶ و ۷) · کارگر impl-feature · برنامه: `../PLAN.md` §۲، §۴.۳
> **پیش‌نیاز:** کارت ۵ فرود آمده (`lib/pm/erp-site.ts`، `@atlas/erpnext` در `apps/smart-org/package.json`، ردیف `ErpSiteLink` روی dev).
> لایه‌ی مشترک `lib/pm/{types,guard,company,projects}.ts` و `components/pm/erp-unavailable.tsx` مالِ **کارت ۶** است: فقط import؛
> امضاها در `./06-projects-pages.md` §«قرارداد لایه‌ی مشترک». نبود آن‌ها ⇒ کد خودت را بنویس و در گزارش بگو `tsc` منتظر فرود ۶ است.
> کارگر: impl-feature چون این کارت بیشتر API و عدد است تا پورت مترونیک (کپی ظاهری‌اش کوچک است).

## مالک مسیر (بی همپوشانی)
`apps/smart-org/app/dashboard/projects/{overview,timesheets}/**` · `apps/smart-org/app/api/pm/{timesheets,overview}/**` ·
`apps/smart-org/lib/pm/timesheets.ts` · `apps/smart-org/components/pm/log-hours-dialog.tsx`.
به `config/menu.ts` (کارت ۶ هر سه ردیف منو را خودش گذاشته — چیزی اضافه نکن)، `projects/page.tsx`، `[id]/**` دست نزن.
> Next سگمنت ثابت را بر `[id]` اولویت می‌دهد و نام پروژه‌ها `PROJ-####` است ⇒ `projects/overview` و `projects/timesheets` با کارت ۶ تعارض ندارند.

## وضع زنده (سنجیده‌ی SMO-M42 روی dev `http://192.168.2.9:8085`، Company `Aatilis Dev`)
- ⚠️ **Employee ساخته نمی‌شود** (provisioner مجوز `Employee` ندارد، dev داده‌ی HR ندارد). سنجیده شد که `Timesheet` **بی `employee`**
  ساخته می‌شود: `employee` فیلد الزامی نیست و تنها `naming_series` + `time_logs` الزامی‌اند؛ `company`، `currency`، `start_date`،
  `end_date`، `total_hours` و `atlas_source='manual'` را سرور خودش پر کرد. مالکِ ساعت = `owner` (کاربر ERPNext ی خودِ عضو) است، نه Employee.
- ⚠️ `Timesheet` **submittable** است: insert ⇒ `docstatus=0`/`status='Draft'`. `PUT /api/resource/Timesheet/<name>` با `{"docstatus":1}`
  ⇒ `Submitted` (سنجیده، کار می‌کند).
- ⚠️ **رول‌آپ فقط پس از submit:** پس از submit، `Task.actual_time` از ۰ به ۲ رسید، `act_start_date` ست شد و `status` خودکار `Working` شد
  (سنجیده). پس «ثبت ساعت» = insert + submit در یک عمل سرور؛ Draft نگه نداریم.
- هر ردیف `time_logs` به `from_time` (datetime، مثل `"2026-11-10 09:00:00"`) و `hours` نیاز دارد (ولیدیشن سرور)؛ `to_time` را سرور حساب می‌کند.
  فیلدهای ما: `activity_type`, `from_time`, `hours`, `project`, `task`, `description`.
- `Activity Type` های موجود روی dev (سنجیده): `Planning`, `Research`, `Proposal Writing`, `Execution`, `Communication`, `توسعه`, `طراحی`,
  `پشتیبانی`, `جلسه`, `agent`. فهرست را **زنده** بخوان (`getList('Activity Type')`)، hard-code نکن.
- شمارش: `GET /api/method/frappe.client.get_count?doctype=Task&filters=[["status","=","Working"]]` ⇒ `{"message":1}` (سنجیده).
- فیلدهای تاریخ به‌شکل `"YYYY-MM-DD 00:00:00"` برمی‌گردند ⇒ `erpDateToIso` ی کارت ۶.
- لغو: `PUT {"docstatus":2}` سپس `DELETE` کار می‌کند (سنجیده) — برای پاک‌سازی آزمون.

## هفته‌ی شمسی (نبودِ ابزار آماده)
`@atlas/persian-date` تابع «هفته» **ندارد** (سنجیده: `toJalali`, `toJalaliDateTime`, `formatJalali`, `jalaliToIso`, `getJalaliYear`,
`getJalaliMonth`, `toGregorian`, `tehranDayIso`, `tehranDayStart`, `tehranDayEnd`, `monthKeyOf`, `recentMonthKeys`, `jalaliMonthStartIso`,
`JalaliDatePicker`). پس در `lib/pm/timesheets.ts` یک کمکی کوچک بنویس: `currentJalaliWeek(): { fromIso: string; toIso: string }` —
شروع **شنبه** به وقت تهران با `tehranDayIso()` + عقب‌رفتن تا شنبه، پایان جمعه. در `packages/core/persian-date` چیزی اضافه نکن (مالک تو نیست).

## منبع کپی (سنجیده‌شده)
- کارت‌های عدد: `vendor/metronic/metronic-tailwind-react-concepts/app/crm/dashboard/{stats.tsx,tasks-overview.tsx}` (۱۵۲ سطر) و
  `app/todo/today/stats-cards.tsx`.
- الگوی درون‌مخزنی که **اولویت دارد**: `apps/smart-org/app/dashboard/overview/page.tsx` — `PageShell` + `StatTile` + قاعده‌ی
  «**فقط عدد واقعی**: هیچ KPI نمایشی، هیچ نمودار با داده‌ی ساختگی». DataGrid ی ساعت‌ها از
  `apps/smart-org/app/dashboard/users/_components/users-table.tsx`؛ فرم/دیالوگ از `app/dashboard/users/_components/user-form-dialog.tsx`.
- `export const dynamic = 'force-dynamic'` (الگوی اپ) ⇒ هیچ `revalidateTag`.

## کار
1. `lib/pm/timesheets.ts` — `listActivityTypes(ctx)`، `logHours(ctx, {task?, project?, activity_type, dateIso, hours, description})`
   (insert سپس submit؛ شکست submit ⇒ سند Draft را لغو/حذف نکن، فقط خطای فارسی و نام سند در لاگ)، `listMyTimesheets(ctx, {fromIso, toIso})`
   (فیلتر `["owner","=",ctx.erpUser]` + بازه‌ی `start_date`)، `myWeekHours(ctx)`، و `currentJalaliWeek()`.
2. `app/api/pm/timesheets/route.ts` — `GET` (ساعت‌های خودِ کاربر در بازه؛ `?project=`/`?task=` اختیاری) و `POST` (ثبت ساعت).
   `app/api/pm/overview/route.ts` — چهار عدد با `get_count`/جمع واقعی روی همان workspace: تسک‌های باز، دیرکرد (`exp_end_date < امروز` و
   وضعیت تمام‌نشده)، تمام‌شده‌ی این هفته‌ی شمسی، ساعت ثبت‌شده‌ی این هفته. خطاها با `pmErrorResponse`.
3. `components/pm/log-hours-dialog.tsx` — `export function LogHoursDialog({ open, onOpenChange, taskName, projectName, onDone })`:
   تاریخ با `JalaliDatePicker`، ساعت (عدد اعشاری)، `activity_type` از فهرست زنده، توضیح. **کارت ۷ آن را import نمی‌کند** (از آن‌جا فقط
   لینک `?task=` می‌آید) — پس امضا را آزادانه ولی مستند بگذار.
4. `app/dashboard/projects/timesheets/page.tsx` — «ساعت‌های من این هفته»: سه `StatTile` (جمع هفته، شمار ردیف‌ها، پروژه‌ی بیشترین ساعت) +
   DataGrid (تاریخ شمسی، پروژه، تسک، فعالیت، ساعت، وضعیت سند) + دکمه‌ی «ثبت ساعت». پارامترهای `?task=`/`?project=` دیالوگ را از پیش پر و باز کنند.
5. `app/dashboard/projects/overview/page.tsx` — `PageShell` + چهار `StatTile` ی بند ۲ + «۵ تسک نزدیک‌ترین مهلت» و «۵ ردیف آخر ساعت».
   هیچ عددی که پشتش `get_count`/جمع واقعی نیست.
6. ERP در دسترس نیست / VIEWER / بی `ErpUserLink` ⇒ `<ErpUnavailable/>` یا پیام فارسی صریح، نه صفحه‌ی خراب.

## پذیرش (خودت اجرا کن، خروجی در گزارش)
- `node_modules/.bin/tsc --noEmit -p apps/smart-org` سبز (`next build` نزن — حافظه‌ی LXC 103).
- با اسکریپت موقت روی dev (کامیت نشود): یک پروژه و تسک آزمون بساز ⇒ `logHours(…, hours: 2)` ⇒ سند `docstatus=1`/`Submitted` و
  `Task.actual_time == 2`؛ `myWeekHours` ⇒ `2`؛ عدد «ساعت این هفته» ی `/api/pm/overview` با همان جمع برابر باشد و عددهای تسک با
  `frappe.client.get_count` ی مستقیم (curl) **یکی** باشند — هر دو عدد را در گزارش بگذار. در پایان: `docstatus:2` سپس `DELETE` ی سند و تسک و پروژه.
- **تست مرورگر نه** (کارت ۱۰).

## کامیت
`git add apps/smart-org/app/dashboard/projects/overview apps/smart-org/app/dashboard/projects/timesheets apps/smart-org/app/api/pm/timesheets apps/smart-org/app/api/pm/overview apps/smart-org/lib/pm/timesheets.ts apps/smart-org/components/pm/log-hours-dialog.tsx`
⇒ `feat(smart-org): PM timesheets and overview numbers (SMO-M42 card 8)`. `git status` تازه؛ هیچ فایل کارت ۶/۷ stage نشود.
