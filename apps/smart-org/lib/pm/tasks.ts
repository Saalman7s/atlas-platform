// lib/pm/tasks.ts — نگاشت DocType ی `Task` ی ERPNext.
//
// قاعده‌ی امنیتی این فایل: **`Task` فیلد `atlas_workspace_id` ندارد.** پس مرز
// محیط کاری از راه `project` می‌آید و این فایل تنها جای تعریف آن است:
//   - خواندن فهرست: فیلتر `["project","in", <پروژه‌های همین workspace>]`
//   - خواندن یک سند: `getList` ی فیلتردار + سنجش پروژه با `getProject` (که خودش
//     روی `atlas_workspace_id` فیلتر دارد) — نه `getDoc` ی خام.
//   - هر نوشتن: اول همان سنجش، بعد PUT.
// تسک بی پروژه (در Desk دستی ساخته شده) در این اپ دیده و نوشته نمی‌شود.
//
// ⚠️ سنجیده‌ی زنده‌ی SMO-M42 (PLAN §۵.۱) که در این فایل کد شده است:
//   - `completed_on` باید همراه `status=Completed` بیاید وگرنه `ValidationError`.
//   - واگذاری: `assign_to.add` ـ `assign_to` **آرایه**؛ `assign_to.remove` **رشته**.
//   - Timesheet ی submit‌شده خودش `status` و `actual_time` را عوض می‌کند ⇒ پس از هر
//     نوشتن، ردیف از سرور دوباره خوانده می‌شود و حالت محلی مرجع نیست.
import 'server-only'
import { ErpNotFoundError } from '@atlas/erpnext'
import { db } from '@/lib/db'
import { PmForbiddenError, type PmContext } from './guard'
import { getProject, listProjectRefs } from './projects'
import {
  erpDateToIso,
  parseAssign,
  type ErpTaskRow,
  type ErpTaskPriority,
  type ErpTaskStatus,
} from './types'

const DOCTYPE = 'Task'

const TASK_FIELDS = [
  'name',
  'subject',
  'project',
  'status',
  'priority',
  'exp_start_date',
  'exp_end_date',
  'expected_time',
  'actual_time',
  'progress',
  'parent_task',
  '_assign',
  'atlas_target_value',
  'atlas_expected_output',
  'atlas_session_code',
  'atlas_unit',
] as const

const VALID_STATUSES: readonly ErpTaskStatus[] = [
  'Open',
  'Working',
  'Pending Review',
  'Overdue',
  'Template',
  'Completed',
  'Cancelled',
]

const VALID_PRIORITIES: readonly ErpTaskPriority[] = ['Low', 'Medium', 'High', 'Urgent']

export function isTaskStatus(v: unknown): v is ErpTaskStatus {
  return typeof v === 'string' && (VALID_STATUSES as readonly string[]).includes(v)
}

export function isTaskPriority(v: unknown): v is ErpTaskPriority {
  return typeof v === 'string' && (VALID_PRIORITIES as readonly string[]).includes(v)
}

type RawTask = Record<string, unknown>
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

function toStatus(v: unknown): ErpTaskStatus {
  const s = str(v)
  return isTaskStatus(s) ? s : 'Open'
}

function toPriority(v: unknown): ErpTaskPriority {
  const p = str(v)
  return isTaskPriority(p) ? p : 'Low'
}

function toRow(raw: RawTask): ErpTaskRow {
  return {
    name: str(raw['name']),
    subject: str(raw['subject']),
    project: nullableStr(raw['project']),
    status: toStatus(raw['status']),
    priority: toPriority(raw['priority']),
    exp_start_date: erpDateToIso(nullableStr(raw['exp_start_date'])),
    exp_end_date: erpDateToIso(nullableStr(raw['exp_end_date'])),
    expected_time: num(raw['expected_time']),
    actual_time: num(raw['actual_time']),
    progress: num(raw['progress']),
    parent_task: nullableStr(raw['parent_task']),
    _assign: nullableStr(raw['_assign']),
    atlas_target_value: nullableStr(raw['atlas_target_value']),
    atlas_expected_output: nullableStr(raw['atlas_expected_output']),
    atlas_session_code: nullableStr(raw['atlas_session_code']),
    atlas_unit: nullableStr(raw['atlas_unit']),
  }
}

/**
 * «امروز» به وقت تهران، نه UTC.
 *
 * `completed_on` یک `Date` ی سمت ERPNext است و سایت روی `Asia/Tehran` تنظیم شده
 * (PLAN §۵.۱). بین ۰۰:۰۰ و ۰۳:۳۰ ی تهران، `toISOString()` روز **قبل** را می‌دهد ⇒
 * تسکی که بامداد بسته می‌شود تاریخ دیروز می‌گرفت.
 */
function todayInTehran(): string {
  // `en-CA` قالب `YYYY-MM-DD` می‌دهد — همان چیزی که فرپی می‌خواهد.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(new Date())
}

/**
 * پروژه‌های همین محیط کاری — مرز امنیتی ی فهرست تسک وقتی `project` داده نشده.
 * خالی بودن یعنی «هیچ تسکی»، نه «همه‌ی تسک‌ها».
 */
async function workspaceProjectNames(ctx: PmContext): Promise<string[]> {
  const refs = await listProjectRefs(ctx)
  return refs.map((r) => r.name)
}

/** پروژه باید مال همین محیط کاری باشد وگرنه `ErpNotFoundError` (نه ۴۰۳ — وجودش هم لو نرود). */
async function assertProjectInWorkspace(ctx: PmContext, project: string | null): Promise<void> {
  if (!project) throw new ErpNotFoundError()
  await getProject(ctx, project)
}

export interface ListTasksOptions {
  project?: string | null
  status?: string
  priority?: string
  assignedToMe?: boolean
  search?: string
  page: number
  pageSize: number
}

async function listFilters(ctx: PmContext, o: ListTasksOptions): Promise<ErpFilter[] | null> {
  const filters: ErpFilter[] = []

  const project = (o.project ?? '').trim()
  if (project.length > 0) {
    // سنجش صریح: پروژه‌ی محیط کاری دیگر ⇒ ۴۰۴، نه فهرست خالی ی گمراه‌کننده.
    await assertProjectInWorkspace(ctx, project)
    filters.push(['project', '=', project])
  } else {
    const names = await workspaceProjectNames(ctx)
    if (names.length === 0) return null
    filters.push(['project', 'in', names])
  }

  if (isTaskStatus(o.status)) filters.push(['status', '=', o.status])
  if (isTaskPriority(o.priority)) filters.push(['priority', '=', o.priority])

  // `_assign` رشته‌ی JSON است ⇒ `like` تنها راه فیلتر سمت سرور (همان کاری که Desk می‌کند).
  if (o.assignedToMe) filters.push(['_assign', 'like', `%${ctx.erpUser}%`])

  const search = (o.search ?? '').trim()
  if (search.length > 0) {
    // تنها یک ستون (نه `or_filters`) چون `frappe.client.get_count` ی شمارش کل
    // `or_filters` نمی‌پذیرد و آن‌وقت عدد صفحه‌بندی با ردیف‌ها نمی‌خواند
    // (همان تصمیم `lib/pm/projects.ts`).
    const field = /^task[-\s]?\d*$/i.test(search) ? 'name' : 'subject'
    filters.push([field, 'like', `%${search}%`])
  }

  return filters
}

export async function listTasks(
  ctx: PmContext,
  o: ListTasksOptions,
): Promise<{ items: ErpTaskRow[]; total: number }> {
  const page = Math.max(1, Math.trunc(o.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Math.trunc(o.pageSize) || 20))

  const filters = await listFilters(ctx, o)
  if (filters === null) return { items: [], total: 0 }

  const [rows, total] = await Promise.all([
    ctx.client.getList<RawTask>(DOCTYPE, {
      fields: [...TASK_FIELDS],
      filters,
      // مهلت نزدیک‌تر بالاتر؛ تسک بی مهلت آخر (فرپی `null` را در `desc` بالا می‌آورد).
      orderBy: 'exp_end_date asc, modified desc',
      limit: pageSize,
      start: (page - 1) * pageSize,
    }),
    ctx.client.getCount(DOCTYPE, filters),
  ])

  return { items: rows.map(toRow), total }
}

/**
 * همه‌ی تسک‌های یک پروژه برای نمای کانبان — بی صفحه‌بندی ولی با سقف صریح.
 * کانبان صفحه‌بندی ندارد؛ `limit: 0` ی فرپی («بی سقف») روی پروژه‌ی شلوغ یک
 * درخواست سنگین است، پس سقف ۵۰۰ با پیام روشن در UI.
 */
export const BOARD_LIMIT = 500

export async function listBoardTasks(
  ctx: PmContext,
  project: string,
): Promise<{ items: ErpTaskRow[]; truncated: boolean }> {
  await assertProjectInWorkspace(ctx, project)
  const rows = await ctx.client.getList<RawTask>(DOCTYPE, {
    fields: [...TASK_FIELDS],
    filters: [['project', '=', project]],
    orderBy: 'exp_end_date asc, modified desc',
    limit: BOARD_LIMIT + 1,
  })
  return { items: rows.slice(0, BOARD_LIMIT).map(toRow), truncated: rows.length > BOARD_LIMIT }
}

export async function getTask(ctx: PmContext, name: string): Promise<ErpTaskRow> {
  const id = name.trim()
  if (id.length === 0) throw new ErpNotFoundError()

  const rows = await ctx.client.getList<RawTask>(DOCTYPE, {
    fields: [...TASK_FIELDS],
    filters: [['name', '=', id]],
    limit: 1,
  })
  const raw = rows[0]
  if (!raw) throw new ErpNotFoundError()

  const row = toRow(raw)
  await assertProjectInWorkspace(ctx, row.project)
  return row
}

// ─────────────────────────────────────────────────────────────────────────────
// نوشتن
// ─────────────────────────────────────────────────────────────────────────────

/** ساخت/ویرایش/واگذاری فقط مالک، ادمین و مدیر. */
function assertCanManage(ctx: PmContext, action: string): void {
  if (!ctx.canManage) throw new PmForbiddenError(`${action} فقط برای مالک، ادمین و مدیر مجاز است.`)
}

export interface CreateTaskInput {
  subject: string
  project: string
  status?: ErpTaskStatus
  priority?: ErpTaskPriority
  exp_start_date?: string | null
  exp_end_date?: string | null
  expected_time?: number | null
  parent_task?: string | null
  atlas_target_value?: string | null
  atlas_expected_output?: string | null
  atlas_session_code?: string | null
  atlas_unit?: string | null
}

export async function createTask(ctx: PmContext, input: CreateTaskInput): Promise<ErpTaskRow> {
  assertCanManage(ctx, 'ساخت تسک')

  const subject = input.subject.trim()
  if (subject.length === 0) throw new PmForbiddenError('موضوع تسک الزامی است.')

  // `project` در این اپ اجباری است (هرچند ERPNext اختیاری می‌داند) — بی آن تسک
  // مرز محیط کاری ندارد و در فهرست خودش هم دیده نمی‌شود.
  await assertProjectInWorkspace(ctx, input.project)

  const doc: Record<string, unknown> = {
    subject,
    project: input.project,
    // پیش‌فرض‌های سرور صریح فرستاده می‌شوند (سنجیده‌ی SMO-M42) تا آنچه در فرم
    // دیده شد همان باشد که ذخیره می‌شود.
    status: input.status ?? 'Open',
    priority: input.priority ?? 'Low',
  }

  if (input.status === 'Completed') doc['completed_on'] = todayInTehran()
  if (input.exp_start_date) doc['exp_start_date'] = input.exp_start_date
  if (input.exp_end_date) doc['exp_end_date'] = input.exp_end_date
  if (input.expected_time !== undefined && input.expected_time !== null && input.expected_time > 0) {
    doc['expected_time'] = input.expected_time
  }
  if (input.parent_task) doc['parent_task'] = input.parent_task
  if (input.atlas_target_value) doc['atlas_target_value'] = input.atlas_target_value
  if (input.atlas_expected_output) doc['atlas_expected_output'] = input.atlas_expected_output
  if (input.atlas_session_code) doc['atlas_session_code'] = input.atlas_session_code
  if (input.atlas_unit) doc['atlas_unit'] = input.atlas_unit

  const created = await ctx.client.insert<RawTask>(DOCTYPE, doc)
  return toRow(created)
}

export interface UpdateTaskInput {
  subject?: string
  priority?: ErpTaskPriority
  exp_start_date?: string | null
  exp_end_date?: string | null
  expected_time?: number | null
  parent_task?: string | null
  atlas_target_value?: string | null
  atlas_expected_output?: string | null
  atlas_session_code?: string | null
  atlas_unit?: string | null
}

export async function updateTask(
  ctx: PmContext,
  name: string,
  input: UpdateTaskInput,
): Promise<ErpTaskRow> {
  assertCanManage(ctx, 'ویرایش تسک')
  // گیت محیط کاری — پیش از هر PUT.
  const current = await getTask(ctx, name)

  const doc: Record<string, unknown> = {}

  if (input.subject !== undefined) {
    const s = input.subject.trim()
    if (s.length === 0) throw new PmForbiddenError('موضوع تسک نمی‌تواند خالی باشد.')
    doc['subject'] = s
  }
  if (input.priority !== undefined) doc['priority'] = input.priority
  // رشته‌ی خالی («») پاک‌کردن فیلد در فرپی است؛ `null` ی ما همان را می‌فرستد.
  if (input.exp_start_date !== undefined) doc['exp_start_date'] = input.exp_start_date ?? ''
  if (input.exp_end_date !== undefined) doc['exp_end_date'] = input.exp_end_date ?? ''
  if (input.expected_time !== undefined) doc['expected_time'] = input.expected_time ?? 0
  if (input.parent_task !== undefined) doc['parent_task'] = input.parent_task ?? ''
  if (input.atlas_target_value !== undefined) doc['atlas_target_value'] = input.atlas_target_value ?? ''
  if (input.atlas_expected_output !== undefined) {
    doc['atlas_expected_output'] = input.atlas_expected_output ?? ''
  }
  if (input.atlas_session_code !== undefined) doc['atlas_session_code'] = input.atlas_session_code ?? ''
  if (input.atlas_unit !== undefined) doc['atlas_unit'] = input.atlas_unit ?? ''

  if (Object.keys(doc).length === 0) return current

  const updated = await ctx.client.update<RawTask>(DOCTYPE, current.name, doc)
  return toRow(updated)
}

/**
 * تغییر وضعیت (کشیدن کارت در کانبان).
 *
 * ⚠️ `Completed` بی `completed_on` ⇒ `ValidationError` (سنجیده‌ی SMO-M42) پس تاریخ
 * امروز همراهش می‌رود؛ و برگشت از `Completed` آن را پاک می‌کند تا سند ناسازگار نماند.
 *
 * برخلاف ویرایش، این یکی برای **مسئول خودِ تسک** هم مجاز است: کارمند باید بتواند
 * کارت خودش را در کانبان جابه‌جا کند بی آن‌که مدیر محیط کاری باشد.
 */
export async function setTaskStatus(
  ctx: PmContext,
  name: string,
  status: ErpTaskStatus,
): Promise<ErpTaskRow> {
  const current = await getTask(ctx, name)
  const isAssignee = parseAssign(current._assign).includes(ctx.erpUser)
  if (!ctx.canManage && !isAssignee) {
    throw new PmForbiddenError('تغییر وضعیت تسک فقط برای مسئول تسک یا مدیر مجاز است.')
  }

  if (current.status === status) return current

  const doc: Record<string, unknown> = { status }
  if (status === 'Completed') doc['completed_on'] = todayInTehran()
  else if (current.status === 'Completed') doc['completed_on'] = ''

  const updated = await ctx.client.update<RawTask>(DOCTYPE, current.name, doc)
  return toRow(updated)
}

// ─────────────────────────────────────────────────────────────────────────────
// واگذاری — ToDo ی فرپی، نه یک فیلد روی Task
// ─────────────────────────────────────────────────────────────────────────────

export interface AssignableUser {
  /** نام User ی ERPNext (ایمیل) — همان مقداری که در `_assign` می‌نشیند. */
  erpUser: string
  fullName: string
  jobTitle: string | null
}

/**
 * فهرست کسانی که می‌شود تسک را به آن‌ها داد = `ErpUserLink` های **باطل‌نشده**ی
 * عضویت‌های **فعال** همین محیط کاری (کارت ۵)، نه `GET /api/resource/User`:
 * کاربر ERPNext ی محیط کاری دیگر یا کاربر سیستمی (`Administrator`، provisioner)
 * نباید در این فهرست باشد.
 */
export async function listAssignableUsers(ctx: PmContext): Promise<AssignableUser[]> {
  const rows = await db.erpUserLink.findMany({
    where: {
      revokedAt: null,
      membership: { workspaceId: ctx.workspaceId, isActive: true },
    },
    select: {
      erpUser: true,
      membership: { select: { jobTitle: true, user: { select: { fullName: true } } } },
    },
  })

  return rows
    .map((r) => ({
      erpUser: r.erpUser,
      fullName: r.membership.user.fullName,
      jobTitle: r.membership.jobTitle ?? null,
    }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, 'fa'))
}

async function assertAssignable(ctx: PmContext, erpUser: string): Promise<void> {
  const users = await listAssignableUsers(ctx)
  if (!users.some((u) => u.erpUser === erpUser)) {
    throw new PmForbiddenError('این کاربر در این محیط کاری دسترسی مدیریت پروژه ندارد.')
  }
}

/**
 * واگذاری: `POST frappe.desk.form.assign_to.add` با `assign_to` ی **آرایه**.
 *
 * `description` موضوع خود تسک می‌شود، نه رشته‌ی خالی — ToDo ی ساخته‌شده همان چیزی
 * است که کارت ۹ از آن اعلان می‌سازد و اعلان بی متن بی‌فایده است.
 *
 * ⚠️ این تماس webhook ی `on_update` ی Task را آتش نمی‌زند (سنجیده‌ی SMO-M42)؛ پس
 * ردیف را خودمان دوباره می‌خوانیم تا `_assign` ی تازه برگردد.
 */
export async function assignTask(ctx: PmContext, name: string, erpUser: string): Promise<ErpTaskRow> {
  assertCanManage(ctx, 'واگذاری تسک')
  const current = await getTask(ctx, name)
  await assertAssignable(ctx, erpUser)

  if (parseAssign(current._assign).includes(erpUser)) return current

  await ctx.client.callMethod('frappe.desk.form.assign_to.add', {
    doctype: DOCTYPE,
    name: current.name,
    assign_to: [erpUser],
    description: current.subject,
  })

  return getTask(ctx, current.name)
}

/**
 * حذف واگذاری.
 * ⚠️ `assign_to.remove` ـ `assign_to` **رشته** است نه آرایه (سنجیده‌ی SMO-M42).
 */
export async function unassignTask(ctx: PmContext, name: string, erpUser: string): Promise<ErpTaskRow> {
  // برداشتن واگذاری از **خودِ آدم** لازم نیست مدیر باشد («این مال من نیست»)؛
  // برداشتن از دیگری کار مدیر است.
  if (erpUser !== ctx.erpUser) assertCanManage(ctx, 'لغو واگذاری تسک')

  const current = await getTask(ctx, name)
  if (!parseAssign(current._assign).includes(erpUser)) return current

  await ctx.client.callMethod('frappe.desk.form.assign_to.remove', {
    doctype: DOCTYPE,
    name: current.name,
    assign_to: erpUser,
  })

  return getTask(ctx, current.name)
}
