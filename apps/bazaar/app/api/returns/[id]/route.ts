// فاز ۵ — جزئیات مرجوعی
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const ret = await db.salesReturn.findFirst({
    where: { id, organizationId },
    include: {
      items: true,
      invoice: { select: { number: true, customerName: true, total: true, beneficiaryId: true, exhibitionId: true } },
    },
  })
  if (!ret) return jsonError('مرجوعی یافت نشد', 404)

  return NextResponse.json({ success: true, data: ret })
}
