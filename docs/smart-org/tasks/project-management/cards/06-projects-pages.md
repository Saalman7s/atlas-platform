# کارت ۶ — فهرست و جزئیات پروژه + لایه‌ی مشترک `lib/pm`

> SMO-M42 · موج ج (موازی با ۷ و ۸) · کارگر impl-metronic · برنامه: `../PLAN.md` §۲، §۴.۳
> **پیش‌نیاز:** کارت ۵ فرود آمده باشد (`lib/pm/erp-site.ts` با `getErpSite`/`getUserErpClient`، `"@atlas/erpnext"` در
> `apps/smart-org/package.json`، یک ردیف `ErpSiteLink` روی dev). نبود هر یک ⇒ توقف و گزارش، نه بازسازی.
> **به `lib/pm/erp-site.ts` و `lib/pm/provision-user.ts` دست نزن** (مالک: کارت ۵).

## مالک مسیر (بی همپوشانی با ۷/۸/۹)
`apps/smart-org/` زیر این مسیرها: `lib/pm/{types.ts,guard.ts,company.ts,projects.ts}` · `components/pm/erp-unavailable.tsx` ·
`app/dashboard/projects/{page.tsx,_strings.ts,_hooks.ts,_components/**}` · `app/dashboard/projects/[id]/{layout.tsx,page.tsx,_components/**}` ·
`app/api/pm/projects/**` · و **تنها مالک `config/menu.ts` در این موج**.
داخل `app/dashboard/projects/[id]/tasks/**` (کارت ۷) و `app/dashboard/projects/{overview,timesheets}/**` (کارت ۸) و
`components/pm/log-hours-dialog.tsx` (کارت ۸) هیچ فایلی نساز.
> Next: سگمنت ثابت بر `[id]` اولویت دارد، پس `projects/overview` ی کارت ۸ با `projects/[id]` نمی‌جنگد (نام پروژه‌ها `PROJ-####` است).

## وضع زنده (سنجیده‌ی SMO-M42 روی dev، ۱۴۰۵/۰۸/۲۰)
- سایت `http://192.168.2.9:8085` (بی هدر Host)، Company پیش‌فرض `Aatilis Dev`.
- `Project` سه فیلد الزامی دارد: `naming_series`، `project_name`، `company`. **سنجیده:** insert بی هیچ‌کدام جز `project_name` موفق شد و
  سرور `naming_series=PROJ-.####` و `company=Aatilis Dev` را خودش پر کرد. برای کاربری که default ی Company ندارد این تضمین نیست ⇒
  `company` را **صریح** بفرست؛ منبعش: `GET /api/method/frappe.client.get_value?doctype=Global Defaults&fieldname=default_company`
  ⇒ `{"message":{"default_company":"Aatilis Dev"}}` (سنجیده). **هیچ ستون/فیلد Company در UI نیست.**
- فیلدهای تاریخ با وجود fieldtype ی `Date` به‌شکل `"2026-11-20 00:00:00"` برمی‌گردند ⇒ `erpDateToIso` لازم است.
- `frappe.client.get_count` با `filters` کار می‌کند (سنجیده ⇒ `{"message":1}`).
- ⚠️ **PLAN §۲ اشتباه بود:** نسخه‌ی React ی `public-profile/projects` در vendor **وجود ندارد** (فقط HTML:
  `vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/public-profile/projects/3-columns.html`). منبع React را از crm بگیر (زیر).

## منبع کپی (سنجیده‌شده، همه در `vendor/metronic/metronic-tailwind-react-concepts/`)
- فهرست + نوار ابزار + جست‌وجو: `app/crm/companies/{page.tsx,page-header.tsx,company-list.tsx}` (company-list ۷۶۲ سطر، DataGrid).
- جزئیات با تب: `app/crm/company/{page.tsx,company-records.tsx}` (`Tabs` در سطر ۲۲ ی company-records.tsx).
- الگوی درون‌مخزنی که **بر مترونیک اولویت دارد**: `apps/smart-org/app/dashboard/users/{page.tsx,_components/users-table.tsx,_hooks.ts}`
  (DataGrid + react-query + گارد نقش + `toJalaliDateTime`)، `apps/smart-org/app/dashboard/overview/page.tsx` (`PageShell` + `StatTile` + «فقط عدد واقعی»)،
  `apps/etebar/app/dashboard/personnel/[id]/layout.tsx` (layout ی تب‌دار برای `[id]`).
- drift های لازم: `@/components/ui/*` ⇒ `@atlas/ui` · داده‌ی mock مترونیک حذف · هر صفحه با `PageShell` (قاعده‌ی ۰ ی
  `docs/core/AGENT_TEMPLATE.md`) · تاریخ‌ها `toJalali`/`toJalaliDateTime` از `@atlas/persian-date` · `export const dynamic = 'force-dynamic'`
  مثل بقیه‌ی صفحه‌های این اپ ⇒ **هیچ `revalidateTag`/کش tag دار** (کارت ۹ هم بر همین حساب می‌کند).

## قرارداد لایه‌ی مشترک — کارت‌های ۷/۸/۹ همین امضاها را import می‌کنند؛ عوض نکن
```ts
// lib/pm/types.ts
export type ErpTaskStatus = 'Open'|'Working'|'Pending Review'|'Overdue'|'Template'|'Completed'|'Cancelled'
export type ErpTaskPriority = 'Low'|'Medium'|'High'|'Urgent'
export interface ErpProjectRow { name: string; project_name: string; status: 'Open'|'Completed'|'Cancelled'
  customer: string|null; expected_start_date: string|null; expected_end_date: string|null
  percent_complete: number; actual_time: number; atlas_workspace_id: string|null }
export interface ErpTaskRow { name: string; subject: string; project: string|null; status: ErpTaskStatus
  priority: ErpTaskPriority; exp_start_date: string|null; exp_end_date: string|null; expected_time: number
  actual_time: number; progress: number; parent_task: string|null; _assign: string|null
  atlas_target_value: string|null; atlas_expected_output: string|null; atlas_session_code: string|null; atlas_unit: string|null }
export interface ErpTimesheetLog { idx: number; activity_type: string|null; from_time: string; hours: number
  project: string|null; task: string|null; description: string|null }
export interface ErpTimesheetRow { name: string; owner: string; status: string; docstatus: 0|1|2
  start_date: string|null; end_date: string|null; total_hours: number; parent_project: string|null
  atlas_source: string|null; time_logs?: ErpTimesheetLog[] }
export const TASK_STATUS_LABELS: Record<ErpTaskStatus, string>      // فارسی
export const TASK_PRIORITY_LABELS: Record<ErpTaskPriority, string>  // فارسی
export function erpDateToIso(v: string|null|undefined): string|null          // «2026-11-20 00:00:00» ⇒ «2026-11-20»
export function parseAssign(raw: string|null|undefined): string[]            // `_assign` ی JSON، با try
export function isDraftTask(t: Pick<ErpTaskRow,'exp_end_date'|'atlas_target_value'|'atlas_expected_output'>): boolean

// lib/pm/guard.ts — روی getUserErpClient ی کارت ۵
export interface PmContext { workspaceId: string; membershipId: string; userId: string; role: string
  erpUser: string; client: ErpClient; canManage: boolean }   // canManage = OWNER|ADMIN|MANAGER
export async function requirePmContext(): Promise<PmContext> // خطای تایپ‌شده: احراز نشده / VIEWER / بی ErpUserLink / بی ErpSiteLink
export function pmErrorResponse(e: unknown): NextResponse    // 401/403/409/503 + پیام فارسی؛ isErpUnavailable ⇒ 503

// lib/pm/company.ts
export async function getDefaultCompany(client: ErpClient, baseUrl: string): Promise<string>  // cache ماژولی per baseUrl

// lib/pm/projects.ts
export async function listProjects(ctx: PmContext, o: { search?: string; status?: string; page: number; pageSize: number }):
  Promise<{ items: ErpProjectRow[]; total: number }>
export async function listProjectRefs(ctx: PmContext): Promise<{ name: string; project_name: string }[]>
export async function getProject(ctx: PmContext, name: string): Promise<ErpProjectRow>
export async function createProject(ctx: PmContext, input: { project_name: string; customer?: string|null
  expected_start_date?: string|null; expected_end_date?: string|null }): Promise<ErpProjectRow>
```
- همه‌ی تماس‌ها **سمت سرور** و با کلاینت per-user (`getUserErpClient`) — جز `getDefaultCompany` که همان کلاینت را می‌گیرد.
- `createProject` همیشه `atlas_workspace_id: ctx.workspaceId` و `company: await getDefaultCompany(...)` می‌گذارد.
- همه‌ی `listProjects/getProject` با فیلتر `["atlas_workspace_id","=",ctx.workspaceId]`؛ پروژه‌ی بی این فیلد دیده نمی‌شود.

## کار
1. لایه‌ی مشترک بالا را دقیقاً با همان امضاها بنویس.
2. `components/pm/erp-unavailable.tsx` — `export function ErpUnavailable({ message }: { message?: string })`: کارت آرام با
   «ERP در دسترس نیست» + دکمه‌ی «تلاش دوباره» (router.refresh). کارت‌های ۷/۸ همین را import می‌کنند؛ امضا را عوض نکن.
3. `app/api/pm/projects/route.ts` — `GET` (page/pageSize/search/status) و `POST` (فقط `ctx.canManage`)؛ `GET ?refs=1` ⇒ `listProjectRefs`.
   شکل پاسخ همان قرارداد اپ: `{ success, data }` / `{ success: false, error }` (مثل `app/api/users/route.ts`).
4. `app/dashboard/projects/page.tsx` — `PageShell` + چهار `StatTile` (همه با `get_count`/جمع واقعی: باز، تمام‌شده، دیرکرد، ساعت ثبت‌شده‌ی
   پروژه‌ها) + DataGrid ی پروژه‌ها (نام، وضعیت، مشتری، درصد پیشرفت با `Progress`، مهلت شمسی) + Sheet ی «پروژه‌ی تازه» برای `canManage`.
5. `app/dashboard/projects/[id]/layout.tsx` — سربرگ پروژه + تب‌ها: «نمای کلی» (`page.tsx` ی خودت)، «تسک‌ها» (`./tasks` ی کارت ۷ — لینک
   می‌گذاری، صفحه را نمی‌سازی)، «ساعت‌ها» (لینک به `/dashboard/projects/timesheets?project=<name>` ی کارت ۸). تا فرود ۷/۸ این دو لینک ۴۰۴ می‌دهند؛
   مثل کامنت‌های موجود `config/menu.ts` همین را کامنت کن.
6. `config/menu.ts` — سه ردیف با آیکن‌های سنجیده‌ی در حال استفاده: `{ title: 'پروژه‌ها', path: '/dashboard/projects', icon: 'notepad' }`،
   `{ title: 'ساعت‌های من', path: '/dashboard/projects/timesheets', icon: 'calendar' }`،
   `{ title: 'داشبورد پروژه', path: '/dashboard/projects/overview', icon: 'chart-line' }` + کامنت «صفحه‌اش در کارت ۷/۸».
7. خطای ERP: هر صفحه `isErpUnavailable` را می‌گیرد ⇒ `<ErpUnavailable/>`، نه صفحه‌ی خراب. VIEWER/بی‌لینک ⇒ پیام صریح فارسی.

## پذیرش (خودت اجرا کن، خروجی در گزارش)
- `node_modules/.bin/tsc --noEmit -p apps/smart-org` سبز (از ریشه؛ `next build` نزن — حافظه‌ی LXC 103 تنگ است).
- با یک اسکریپت موقت (کامیت نشود) روی dev: `createProject` ⇒ ردیفی با `company="Aatilis Dev"` و `atlas_workspace_id` ی درست؛
  `listProjects` همان را برمی‌گرداند؛ پروژه‌ی بی `atlas_workspace_id` در خروجی **نیست**. در پایان پروژه‌ی آزمون را حذف کن.
- فهرست drift ها از مترونیک در گزارش. **تست مرورگر نه** (کارت ۱۰).

## کامیت
`git add apps/smart-org/lib/pm apps/smart-org/components/pm apps/smart-org/app/dashboard/projects apps/smart-org/app/api/pm/projects apps/smart-org/config/menu.ts`
⇒ `feat(smart-org): PM projects pages and shared lib/pm layer (SMO-M42 card 6)`.
checkout مشترک: `git status` تازه بگیر و هیچ فایل دیگری stage نکن.
