// lib/pm/projects.ts — نگاشت DocType ی `Project` ی ERPNext به `ErpProjectRow`.
//
// قاعده‌ی امنیتی این فایل: **هر خواندن و هر نوشتن فیلتر
// `["atlas_workspace_id","=",ctx.workspaceId]` دارد.** پروژه‌ی بی این فیلد (مثلاً
// سندی که در Desk دستی ساخته شده) در این اپ دیده نمی‌شود — حتی با دانستن نامش،
// چون `getProject` هم با `getList` ی فیلتردار می‌خواند نه `getDoc`.
import 'server-only'
import { ErpNotFoundError } from '@atlas/erpnext'
import { db } from '@/lib/db'
import { getDefaultCompany } from './company'
import { ErpSiteNotLinkedError } from './erp-site'
import { PmForbiddenError, type PmContext } from './guard'
import { erpDateToIso, type ErpProjectRow } from './types'

const DOCTYPE = 'Project'

const PROJECT_FIELDS = [
  'name',
  'project_name',
  'status',
  'customer',
  'expected_start_date',
  'expected_end_date',
  'percent_complete',
  'actual_time',
  'atlas_workspace_id',
] as const

const PROJECT_STATUSES = ['Open', 'Completed', 'Cancelled'] as const
export type ErpProjectStatus = (typeof PROJECT_STATUSES)[number]

/** شکل خامی که فرپی برمی‌گرداند — همه‌ی فیلدها ممکن است غایب یا null باشند. */
type RawProject = Record<string, unknown>

type ErpFilter = [string, string, unknown]

function str(v: unknown): string {
  return typeof v === 'string' ? v : v === null || v === undefined ? '' : String(v)
}

function nullableStr(v: unknown): string | null {
  const s = str(v).trim()
  return s.length === 0 ? null : s
}

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(str(v))
  return Number.isFinite(n) ? n : 0
}

function toStatus(v: unknown): ErpProjectStatus {
  const s = str(v)
  return (PROJECT_STATUSES as readonly string[]).includes(s) ? (s as ErpProjectStatus) : 'Open'
}

function toRow(raw: RawProject): ErpProjectRow {
  return {
    name: str(raw['name']),
    project_name: str(raw['project_name']) || str(raw['name']),
    status: toStatus(raw['status']),
    customer: nullableStr(raw['customer']),
    expected_start_date: erpDateToIso(nullableStr(raw['expected_start_date'])),
    expected_end_date: erpDateToIso(nullableStr(raw['expected_end_date'])),
    percent_complete: num(raw['percent_complete']),
    actual_time: num(raw['actual_time']),
    atlas_workspace_id: nullableStr(raw['atlas_workspace_id']),
  }
}

/** فیلتر پایه — هرگز حذف نمی‌شود. */
function baseFilters(ctx: PmContext): ErpFilter[] {
  return [['atlas_workspace_id', '=', ctx.workspaceId]]
}

/**
 * جست‌وجو تنها روی **یک** ستون اعمال می‌شود (نه `or_filters`) چون
 * `frappe.client.get_count` ی شمارش کل، `or_filters` را نمی‌پذیرد و آن‌وقت عدد
 * صفحه‌بندی با ردیف‌های نشان‌داده‌شده نمی‌خواند. نام سند (`PROJ-####`) الگوی
 * روشنی دارد ⇒ اگر عبارت شبیه شناسه بود روی `name` می‌گردیم، وگرنه روی
 * `project_name`.
 */
function searchFilter(search: string): ErpFilter | null {
  const q = search.trim()
  if (q.length === 0) return null
  const field = /^proj[-\s]?\d*$/i.test(q) || /^\d{3,}$/.test(q) ? 'name' : 'project_name'
  return [field, 'like', `%${q}%`]
}

function listFilters(ctx: PmContext, o: { search?: string; status?: string }): ErpFilter[] {
  const filters = baseFilters(ctx)
  const s = searchFilter(o.search ?? '')
  if (s) filters.push(s)
  const status = (o.status ?? '').trim()
  if (status.length > 0 && (PROJECT_STATUSES as readonly string[]).includes(status)) {
    filters.push(['status', '=', status])
  }
  return filters
}

export async function listProjects(
  ctx: PmContext,
  o: { search?: string; status?: string; page: number; pageSize: number },
): Promise<{ items: ErpProjectRow[]; total: number }> {
  const page = Math.max(1, Math.trunc(o.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Math.trunc(o.pageSize) || 20))
  const filters = listFilters(ctx, o)

  const [rows, total] = await Promise.all([
    ctx.client.getList<RawProject>(DOCTYPE, {
      fields: [...PROJECT_FIELDS],
      filters,
      orderBy: 'modified desc',
      limit: pageSize,
      start: (page - 1) * pageSize,
    }),
    ctx.client.getCount(DOCTYPE, filters),
  ])

  return { items: rows.map(toRow), total }
}

/** فهرست کوتاه برای Select ی «پروژه» در کارت ۷/۸ — بی صفحه‌بندی، فقط دو ستون. */
export async function listProjectRefs(ctx: PmContext): Promise<{ name: string; project_name: string }[]> {
  const rows = await ctx.client.getList<RawProject>(DOCTYPE, {
    fields: ['name', 'project_name'],
    filters: baseFilters(ctx),
    orderBy: 'project_name asc',
    // سقف صریح: یک Select با بیش از این تعداد گزینه خودش مشکل UI است، و
    // `limit: 0` ی فرپی یعنی «همه» که روی سایت شلوغ یک درخواست سنگین است.
    limit: 500,
  })
  return rows.map((r) => ({ name: str(r['name']), project_name: str(r['project_name']) || str(r['name']) }))
}

export async function getProject(ctx: PmContext, name: string): Promise<ErpProjectRow> {
  const id = name.trim()
  if (id.length === 0) throw new ErpNotFoundError()

  const rows = await ctx.client.getList<RawProject>(DOCTYPE, {
    fields: [...PROJECT_FIELDS],
    filters: [...baseFilters(ctx), ['name', '=', id]],
    limit: 1,
  })
  const row = rows[0]
  if (!row) throw new ErpNotFoundError()
  return toRow(row)
}

export async function createProject(
  ctx: PmContext,
  input: {
    project_name: string
    customer?: string | null
    expected_start_date?: string | null
    expected_end_date?: string | null
  },
): Promise<ErpProjectRow> {
  // دفاع در عمق: route هم می‌سنجد، ولی این تابع تنها جای نوشتن است.
  if (!ctx.canManage) throw new PmForbiddenError('ساخت پروژه فقط برای مالک، ادمین و مدیر مجاز است.')

  const projectName = input.project_name.trim()
  if (projectName.length === 0) throw new PmForbiddenError('نام پروژه الزامی است.')

  // `baseUrl` کلید کش ی `getDefaultCompany` است؛ `PmContext` آن را حمل نمی‌کند
  // (قرارداد کارت ۶) پس از همان ردیفی خوانده می‌شود که کلاینت از آن ساخته شد.
  const site = await db.erpSiteLink.findUnique({
    where: { workspaceId: ctx.workspaceId },
    select: { baseUrl: true },
  })
  if (!site) throw new ErpSiteNotLinkedError(ctx.workspaceId)

  const company = await getDefaultCompany(ctx.client, site.baseUrl)

  const created = await ctx.client.insert<RawProject>(DOCTYPE, {
    project_name: projectName,
    company,
    status: 'Open',
    atlas_workspace_id: ctx.workspaceId,
    ...(input.customer ? { customer: input.customer } : {}),
    ...(input.expected_start_date ? { expected_start_date: input.expected_start_date } : {}),
    ...(input.expected_end_date ? { expected_end_date: input.expected_end_date } : {}),
  })

  return toRow(created)
}

/**
 * عددهای کارت‌های بالای صفحه‌ی فهرست — همه شمارش/جمع واقعی روی ERP، هیچ KPI ی
 * نمایشی (قاعده‌ی «فقط عدد واقعی» ی `dashboard/overview`).
 *
 * «دیرکرد» سمت ERP سنجیده می‌شود (`expected_end_date < today` و وضعیت باز)، نه با
 * فیلتر کردن صفحه‌ی جاری در مرورگر.
 *
 * بیرون قرارداد کارت ۶ است (افزوده)؛ داشبورد عددی کارت ۸ مال خودش است
 * (`/api/pm/overview`) و این‌جا فقط چهار عدد همین صفحه ساخته می‌شود.
 */
export async function getProjectStats(ctx: PmContext): Promise<{
  open: number
  completed: number
  overdue: number
  loggedHours: number
}> {
  const today = new Date().toISOString().slice(0, 10)
  const base = baseFilters(ctx)

  const [open, completed, overdue, rows] = await Promise.all([
    ctx.client.getCount(DOCTYPE, [...base, ['status', '=', 'Open']]),
    ctx.client.getCount(DOCTYPE, [...base, ['status', '=', 'Completed']]),
    ctx.client.getCount(DOCTYPE, [
      ...base,
      ['status', '=', 'Open'],
      // Frappe wraps date filters in ifnull(…, '0001-01-01'), so a project with
      // no deadline would count as overdue without this guard.
      ['expected_end_date', 'is', 'set'],
      ['expected_end_date', '<', today],
    ]),
    ctx.client.getList<RawProject>(DOCTYPE, {
      fields: ['actual_time'],
      filters: base,
      limit: 0, // صفر در فرپی یعنی «بی سقف» — جمع باید روی همه‌ی پروژه‌ها باشد
    }),
  ])

  const loggedHours = rows.reduce((sum, r) => sum + num(r['actual_time']), 0)
  return { open, completed, overdue, loggedHours: Math.round(loggedHours * 100) / 100 }
}
