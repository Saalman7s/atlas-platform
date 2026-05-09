import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const { id } = await params
  const item = await db.purchaseRequest.findUnique({
    where: { id },
    include: { personnel: true },
  })
  if (!item) return jsonError('درخواست یافت نشد', 404)
  if (item.status !== 'TERMS_SET') return jsonError('ابتدا باید فروشگاه شرایط خرید را تعیین کند', 400)

  // بررسی دسترسی: پرسنل صاحب درخواست یا ادمین
  const isFullAccess = FULL_ACCESS_ROLES.includes(user.role)
  if (!isFullAccess) {
    const personnel = await db.personnel.findFirst({
      where: {
        OR: [
          ...(user.phone ? [{ mobile: user.phone }] : []),
          ...(user.email ? [{ email: user.email }] : []),
        ],
        deletedAt: null,
      },
      select: { id: true },
    })
    if (!personnel || personnel.id !== item.personnelId) {
      return jsonError('شما مجاز به تایید این درخواست نیستید', 403)
    }
  }

  const updated = await db.purchaseRequest.update({
    where: { id },
    data: {
      status: 'PERSONNEL_CONFIRMED',
      personnelConfirmedAt: new Date(),
    },
  })
  return NextResponse.json({ success: true, data: updated })
}
