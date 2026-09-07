// Source: apps/bazaar/app/api/categories/[id]/route.ts (الگوی PATCH با محدودهٔ organizationId
// و پیام خطای فارسی روشن روی نام تکراری، به‌جای ۵۰۰ خام از P2002)
//
// فقط PATCH — نه DELETE. تأمین‌کننده به Product/PurchaseInvoice/ImportBatch/InvoiceItem/
// SalesReturnItem گره خورده؛ حذف واقعی این‌ها را می‌شکند. غیرفعال‌سازی همان PATCH با
// `{ isActive: false }` است، نه یک مسیر جدا.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { supplierUpdateSchema } from '../../../(protected)/suppliers/lib/validation'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.supplier.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('تأمین‌کننده یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = supplierUpdateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  if (data.name !== undefined) {
    const conflicting = await db.supplier.findFirst({
      where: { organizationId, name: { equals: data.name, mode: 'insensitive' }, id: { not: id } },
    })
    if (conflicting) {
      return jsonError(`تأمین‌کننده‌ای با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
  }

  try {
    const supplier = await db.supplier.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.phone !== undefined ? { phone: data.phone || null } : {}),
        ...(data.address !== undefined ? { address: data.address || null } : {}),
        ...(data.bankAccount !== undefined ? { bankAccount: data.bankAccount || null } : {}),
        ...(data.contactPerson !== undefined ? { contactPerson: data.contactPerson || null } : {}),
        ...(data.note !== undefined ? { note: data.note || null } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    })
    return NextResponse.json({ success: true, data: supplier })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`تأمین‌کننده‌ای با نام «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
    throw error
  }
}
