import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { changePromotionStatusSchema } from '@/lib/validations/promotion'
import { PROMOTION_STATUS_TRANSITIONS } from '@/lib/constants/promotion'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const promotion = await db.promotion.findUnique({ where: { id } })
  if (!promotion) return NextResponse.json({ success: false, error: 'تبلیغ یافت نشد' }, { status: 404 })

  try {
    const body = await req.json()
    const { status } = changePromotionStatusSchema.parse(body)

    const allowed = PROMOTION_STATUS_TRANSITIONS[promotion.status] || []
    if (!allowed.includes(status)) {
      return NextResponse.json({ success: false, error: 'انتقال وضعیت مجاز نیست' }, { status: 400 })
    }

    const updated = await db.promotion.update({ where: { id }, data: { status } })

    return NextResponse.json({
      success: true,
      data: { ...updated, budget: updated.budget.toString(), spentAmount: updated.spentAmount.toString() },
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ success: false, error: 'خطای سرور' }, { status: 500 })
  }
}
