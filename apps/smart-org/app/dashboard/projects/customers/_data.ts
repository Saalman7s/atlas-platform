// app/dashboard/projects/customers/_data.ts — سرور تابع فهرست مشتریان ERP.
//
// SMO-M60 کارت ۱۶ — read-only DataGrid.
// source pattern: lib/pm/projects.ts (فیلتر + نگاشت) + overview/page.tsx (server
// component direct fetch).
//
// «پروژه‌های هر مشتری» با یک getCount-per-customer گران است، پس در عوض همه‌ی
// پروژه‌های workspace را یک‌بار می‌گیریم و در حافظه شمارش می‌کنیم (cheap join).
import 'server-only'
import { requirePmContext } from '@/lib/pm/guard'

export interface ErpCustomerRow {
  name: string
  customer_name: string
  customer_group: string | null
  territory: string | null
  mobile_no: string | null
  email_id: string | null
  projectCount: number
}

type RawCustomer = Record<string, unknown>
type RawProject = Record<string, unknown>

function str(v: unknown): string {
  return typeof v === 'string' ? v : ''
}
function nullStr(v: unknown): string | null {
  const s = str(v).trim()
  return s.length > 0 ? s : null
}

function toCustomerRow(raw: RawCustomer, projectCount: number): ErpCustomerRow {
  return {
    name: str(raw['name']),
    customer_name: str(raw['customer_name']) || str(raw['name']),
    customer_group: nullStr(raw['customer_group']),
    territory: nullStr(raw['territory']),
    mobile_no: nullStr(raw['mobile_no']),
    email_id: nullStr(raw['email_id']),
    projectCount,
  }
}

export interface CustomersResult {
  items: ErpCustomerRow[]
  workspaceId: string
  canManage: boolean
}

/**
 * فهرست مشتریان ERP + شمار پروژه‌های هر مشتری در این workspace.
 * حداکثر ۵۰۰ مشتری برمی‌گردد — کافی برای هر محیط کاری عادی.
 */
export async function fetchCustomers(search?: string): Promise<CustomersResult> {
  const ctx = await requirePmContext()

  const filters: unknown[] = []
  if (search?.trim()) {
    filters.push(['customer_name', 'like', `%${search.trim()}%`])
  }

  // مشتریان
  const rawCustomers = await ctx.client.getList<RawCustomer>('Customer', {
    fields: ['name', 'customer_name', 'customer_group', 'territory', 'mobile_no', 'email_id'],
    filters: filters.length ? filters : undefined,
    orderBy: 'customer_name asc',
    limit: 500,
  })

  // پروژه‌های workspace — فقط فیلد customer
  const rawProjects = await ctx.client.getList<RawProject>('Project', {
    fields: ['name', 'customer'],
    filters: [['atlas_workspace_id', '=', ctx.workspaceId]],
    limit: 2000,
  })

  // شمارش پروژه به‌ازای customer name
  const countMap = new Map<string, number>()
  for (const p of rawProjects) {
    const c = str(p['customer']).trim()
    if (c) countMap.set(c, (countMap.get(c) ?? 0) + 1)
  }

  const items = rawCustomers.map((r) =>
    toCustomerRow(r, countMap.get(str(r['customer_name'])) ?? countMap.get(str(r['name'])) ?? 0),
  )

  return { items, workspaceId: ctx.workspaceId, canManage: ctx.canManage }
}
