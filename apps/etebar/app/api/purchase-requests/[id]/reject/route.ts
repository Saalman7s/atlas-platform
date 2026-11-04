import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { purchaseRequestRejectSchema } from '@/lib/validations/introduction-request'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role)) return jsonError('دسترسی غیرمجاز', 403)

  const { id } = await params
  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنه درخواست نامعتبر است', 400) }

  const parsed = purchaseRequestRejectSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const item = await db.purchaseRequest.findUnique({ where: { id } })
  if (!item) return jsonError('درخواست یافت نشد', 404)
  if (['COMPLETED', 'REJECTED'].includes(item.status)) {
    return jsonError('وضعیت فعلی درخواست قابل تغییر نیست', 400)
  }

  const updated = await db.purchaseRequest.update({
    where: { id },
    data: {
      status: 'REJECTED',
      rejectionNote: parsed.data.rejectionNote || null,
      rejectedAt: new Date(),
      rejectedById: user.id,
    },
  })
  return NextResponse.json({ success: true, data: updated })
}
