// GET /api/shifts/[id] — جزئیات شیفت با تفکیک پرداخت به روش
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const shift = await db.shift.findUnique({
    where: { id },
    include: {
      openedBy: { select: { id: true, name: true } },
      closedBy: { select: { id: true, name: true } },
    },
  })
  if (!shift || shift.organizationId !== organizationId) return jsonError('شیفت یافت نشد', 404)

  // OPERATOR فقط شیفت خودش را می‌بیند
  if (user.role === 'OPERATOR' && shift.openedById !== user.id) {
    return jsonError('دسترسی ممنوع', 403)
  }

  // تفکیک پرداخت به روش — گزارش پایان شیفت
  const paymentBreakdown = await db.payment.groupBy({
    by: ['method'],
    where: { shiftId: id, status: 'SUCCESS' },
    _sum: { amount: true },
    _count: { id: true },
  })

  const invoiceCount = await db.invoice.count({
    where: {
      payments: { some: { shiftId: id, status: 'SUCCESS' } },
      status: 'CONFIRMED',
    },
  })

  return NextResponse.json({
    success: true,
    data: { shift, paymentBreakdown, invoiceCount },
  })
}
