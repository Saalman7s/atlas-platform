import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'

const PERSONNEL_ROLES = ['PERSONNEL']
const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

/**
 * POST /api/purchase-requests/:id/confirm
 * تأیید درخواست خرید توسط پرسنل
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()

  const canConfirm = PERSONNEL_ROLES.includes(user.role) || FULL_ACCESS_ROLES.includes(user.role)
  if (!canConfirm) return jsonError('دسترسی غیرمجاز', 403)

  const { id } = await params

  const item = await db.purchaseRequest.findUnique({
    where: { id },
    include: { personnel: true }
  })

  if (!item) return jsonError('درخواست یافت نشد', 404)
  if (item.status !== 'TERMS_SET') {
    return jsonError('فقط درخواست‌هایی که شرایط تعیین شده قابل تأیید هستند', 400)
  }

  // اگر کاربر پرسنل است، بررسی کن که فقط درخواست خودش را تأیید کند
  if (user.role === 'PERSONNEL') {
    const personnel = await db.personnel.findFirst({
      where: {
        OR: [
          ...(user.phone ? [{ mobile: user.phone }] : []),
          ...(user.email ? [{ email: user.email }] : []),
        ],
        deletedAt: null,
      },
    })
    if (!personnel || personnel.id !== item.personnelId) {
      return jsonError('شما فقط می‌توانید درخواست‌های خود را تأیید کنید', 403)
    }
  }

  const updated = await db.purchaseRequest.update({
    where: { id },
    data: {
      status: 'CONFIRMED',
      personnelConfirmedAt: new Date(),
    },
  })

  return NextResponse.json({ success: true, data: updated })
}
