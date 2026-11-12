// lib/pm/lookup.ts — جستجوی ERP برای کامبوباکس‌های فرم‌ها (کارت ۱۴).
//
// هر کلید یک DocType یا منبع داخلی را نگاشت می‌دهد.
// مشتری ERP: برای همه‌ی کلیدها از ctx.client (per-user) استفاده می‌شود،
// به‌جز `customer` که ممکن است Projects User دسترسی خواندن نداشته باشد —
// در آن صورت provisioner client جایگزین می‌شود (ببینید handleCustomer).
import 'server-only'
import { getErpSite } from './erp-site'
import { getProject, listProjectRefs } from './projects'
import { listAssignableUsers } from './tasks'
import type { PmContext } from './guard'
import { ErpNotFoundError } from '@atlas/erpnext'

export type LookupKey = 'customer' | 'project' | 'task' | 'user' | 'activity_type'

const LOOKUP_KEYS: LookupKey[] = ['customer', 'project', 'task', 'user', 'activity_type']

export interface LookupOption {
  value: string
  label: string
  description?: string
}

export class LookupUnknownKeyError extends Error {
  constructor(key: string) {
    super(`کلید جستجوی ناشناخته: ${key}`)
    this.name = 'LookupUnknownKeyError'
  }
}

export class LookupMissingParamError extends Error {
  constructor(param: string) {
    super(`پارامتر الزامی وجود ندارد: ${param}`)
    this.name = 'LookupMissingParamError'
  }
}

export class LookupForbiddenError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LookupForbiddenError'
  }
}

export function isLookupKey(key: string): key is LookupKey {
  return (LOOKUP_KEYS as string[]).includes(key)
}

type RawDoc = Record<string, unknown>

function str(v: unknown): string {
  return typeof v === 'string' ? v : v === null || v === undefined ? '' : String(v)
}

/** مشتری: تعداد نتایج */
async function handleCustomer(
  ctx: PmContext,
  q: string,
): Promise<LookupOption[]> {
  const filters: unknown[] = [['customer_type', '!=', '']] // همه‌ی مشتریان
  if (q.trim()) {
    filters.push(['customer_name', 'like', `%${q.trim()}%`])
  }

  async function fetchWithClient(client: typeof ctx.client): Promise<LookupOption[]> {
    const rows = await client.getList<RawDoc>('Customer', {
      fields: ['name', 'customer_name'],
      filters,
      orderBy: 'customer_name asc',
      limit: 20,
    })
    return rows.map((r) => ({
      value: str(r['name']),
      label: str(r['customer_name']) || str(r['name']),
    }))
  }

  // ابتدا با کلاینت per-user امتحان می‌کنیم.
  // اگر Projects User دسترسی read به Customer نداشت (403/PermissionError)،
  // از provisioner client استفاده می‌شود.
  try {
    return await fetchWithClient(ctx.client)
  } catch (e) {
    // ErpError با status 403 یا پیام PermissionError
    const msg = e instanceof Error ? e.message : String(e)
    const is403 =
      (e as { status?: number }).status === 403 ||
      msg.includes('PermissionError') ||
      msg.includes('Not Permitted') ||
      msg.includes('403')
    if (!is403) throw e
    // fallback به provisioner
    const provClient = await getErpSite(ctx.workspaceId)
    return await fetchWithClient(provClient)
  }
}

/** پروژه: فیلتر atlas_workspace_id = ctx.workspaceId */
async function handleProject(
  ctx: PmContext,
  q: string,
): Promise<LookupOption[]> {
  const refs = await listProjectRefs(ctx)
  const lq = q.trim().toLowerCase()
  const filtered = lq
    ? refs.filter(
        (r) =>
          r.project_name.toLowerCase().includes(lq) ||
          r.name.toLowerCase().includes(lq),
      )
    : refs
  return filtered.slice(0, 20).map((r) => ({
    value: r.name,
    label: r.project_name || r.name,
  }))
}

/** تسک: نیاز به project param دارد و پروژه باید متعلق به workspace باشد. */
async function handleTask(
  ctx: PmContext,
  q: string,
  project: string,
): Promise<LookupOption[]> {
  if (!project.trim()) {
    throw new LookupMissingParamError('project')
  }

  // بررسی مالکیت پروژه (getProject فیلتر workspace را دارد)
  try {
    await getProject(ctx, project.trim())
  } catch (e) {
    if (e instanceof ErpNotFoundError) {
      throw new LookupForbiddenError('این پروژه در محیط کاری شما وجود ندارد.')
    }
    throw e
  }

  const filters: unknown[] = [['project', '=', project.trim()]]
  if (q.trim()) {
    filters.push(['subject', 'like', `%${q.trim()}%`])
  }

  const rows = await ctx.client.getList<RawDoc>('Task', {
    fields: ['name', 'subject'],
    filters,
    orderBy: 'subject asc',
    limit: 20,
  })
  return rows.map((r) => ({
    value: str(r['name']),
    label: str(r['subject']) || str(r['name']),
  }))
}

/** کاربر: از listAssignableUsers (db) با فیلتر محلی روی q */
async function handleUser(
  ctx: PmContext,
  q: string,
): Promise<LookupOption[]> {
  const users = await listAssignableUsers(ctx)
  const lq = q.trim().toLowerCase()
  const filtered = lq
    ? users.filter(
        (u) =>
          u.fullName.toLowerCase().includes(lq) ||
          u.erpUser.toLowerCase().includes(lq),
      )
    : users
  return filtered.slice(0, 20).map((u) => ({
    value: u.erpUser,
    label: u.fullName,
    description: u.jobTitle ?? undefined,
  }))
}

/** نوع فعالیت: Activity Type */
async function handleActivityType(
  ctx: PmContext,
  q: string,
): Promise<LookupOption[]> {
  const filters: unknown[] = []
  if (q.trim()) {
    filters.push(['name', 'like', `%${q.trim()}%`])
  }

  const rows = await ctx.client.getList<RawDoc>('Activity Type', {
    fields: ['name'],
    filters,
    orderBy: 'name asc',
    limit: 20,
  })
  return rows.map((r) => ({
    value: str(r['name']),
    label: str(r['name']),
  }))
}

/**
 * تابع اصلی lookup — از route فراخوانی می‌شود.
 *
 * @throws LookupUnknownKeyError — کلید ناشناخته
 * @throws LookupMissingParamError — پارامتر الزامی وجود ندارد (task بدون project)
 * @throws LookupForbiddenError — پروژه متعلق به workspace نیست
 * @throws ErpError — خطای ERP
 */
export async function lookup(
  ctx: PmContext,
  doctype: string,
  q: string,
  project?: string,
): Promise<LookupOption[]> {
  if (!isLookupKey(doctype)) {
    throw new LookupUnknownKeyError(doctype)
  }

  switch (doctype) {
    case 'customer':
      return handleCustomer(ctx, q)
    case 'project':
      return handleProject(ctx, q)
    case 'task':
      return handleTask(ctx, q, project ?? '')
    case 'user':
      return handleUser(ctx, q)
    case 'activity_type':
      return handleActivityType(ctx, q)
  }
}
