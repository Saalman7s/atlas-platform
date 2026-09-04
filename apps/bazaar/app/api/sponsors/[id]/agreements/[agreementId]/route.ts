import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; agreementId: string }> },
) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id: sponsorCompanyId, agreementId } = await params
  const existing = await db.sponsorAgreement.findFirst({
    where: { id: agreementId, sponsorCompanyId, organizationId },
  })
  if (!existing) return jsonError('قرارداد یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const { isActive } = (body ?? {}) as Record<string, unknown>
  if (typeof isActive !== 'boolean') return jsonError('isActive باید boolean باشد', 422)

  const agreement = await db.sponsorAgreement.update({
    where: { id: agreementId },
    data: { isActive },
    include: { exhibition: { select: { id: true, title: true } } },
  })
  return NextResponse.json({ success: true, data: agreement })
}
