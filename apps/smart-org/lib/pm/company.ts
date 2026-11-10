// lib/pm/company.ts — «شرکت» ی ERPNext برای سندهایی که آن را الزامی می‌دانند.
//
// چرا جداست: `Project.company` فیلد الزامی است و در UI ی ما **هیچ ستون/فیلد
// شرکتی نیست** (سنجیده‌ی SMO-M42: کاربر نباید آن را ببیند، ولی سند بی آن ممکن
// است رد شود اگر کاربر default ی Company نداشته باشد) ⇒ مقدار از Global Defaults
// ی خود سایت می‌آید و در حافظه‌ی ماژول per-baseUrl کش می‌شود.
import 'server-only'
import { ErpError } from '@atlas/erpnext'
import type { ErpClient } from '@atlas/erpnext'

/** کش per-baseUrl، نه per-user: شرکت پیش‌فرض خصیصه‌ی سایت است، نه کاربر. */
const cache = new Map<string, string>()

/**
 * شرکت پیش‌فرض سایت ERPNext. سنجیده روی dev:
 * `GET /api/method/frappe.client.get_value?doctype=Global Defaults&fieldname=default_company`
 * ⇒ `{"message":{"default_company":"Aatilis Dev"}}`.
 *
 * اگر Global Defaults خالی/بی‌دسترسی بود، به تنها Company ی موجود عقب می‌نشیند —
 * چون سایت تک‌شرکتی (حالت ما و حالت هر مشتری در آغاز) جواب یکتا دارد و بهتر از
 * شکست ساخت پروژه است. اگر هیچ‌کدام نبود خطای صریح، نه رشته‌ی خالی.
 */
export async function getDefaultCompany(client: ErpClient, baseUrl: string): Promise<string> {
  const hit = cache.get(baseUrl)
  if (hit) return hit

  let company = ''
  try {
    const res = await client.callMethod<{ default_company?: string | null } | null>(
      'frappe.client.get_value',
      { doctype: 'Global Defaults', fieldname: 'default_company' },
      { httpMethod: 'GET' },
    )
    company = (res?.default_company ?? '').trim()
  } catch (e) {
    // خطای در دسترس نبودن ERP باید بالا برود (UI «تلاش دوباره» می‌دهد)؛
    // خطای دسترسی/نبود مقدار ⇒ عقب‌نشینی زیر.
    if (!(e instanceof ErpError)) throw e
    if (e.name === 'ErpUnavailableError') throw e
  }

  if (company.length === 0) {
    const rows = await client.getList<{ name: string }>('Company', { fields: ['name'], limit: 2 })
    if (rows.length === 1) company = String(rows[0]?.name ?? '').trim()
  }

  if (company.length === 0) {
    throw new ErpError('شرکت پیش‌فرض در ERPNext تعیین نشده است؛ ساخت پروژه ممکن نیست.')
  }

  cache.set(baseUrl, company)
  return company
}

/** برای تست/اسکریپت — کش را خالی می‌کند. در مسیر درخواست صدا زده نمی‌شود. */
export function clearDefaultCompanyCache(): void {
  cache.clear()
}
