import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { changeStatusSchema } from '@/lib/validations/contract'
import { CONTRACT_STATUS_TRANSITIONS } from '@/lib/constants/contract'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const contract = await db.contract.findUnique({ where: { id } })
  if (!contract) return NextResponse.json({ success: false, error: 'قرارداد یافت نشد' }, { status: 404 })

  try {
    const body = await req.json()
    const validated = changeStatusSchema.parse(body)

    const allowed = CONTRACT_STATUS_TRANSITIONS[contract.status] ?? []
    if (!allowed.includes(validated.status)) {
      return NextResponse.json({
        success: false,
        error: `انتقال از ${contract.status} به ${validated.status} مجاز نیست`,
      }, { status: 400 })
    }

    const updated = await db.contract.update({
      where: { id },
      data: { status: validated.status as 'DRAFT' | 'ACTIVE' | 'EXPIRED' | 'TERMINATED' | 'SUSPENDED' },
    })

    return NextResponse.json({ success: true, data: { ...updated, totalAmount: updated.totalAmount.toString() }, message: 'وضعیت قرارداد تغییر کرد' })
  } catch (e: unknown) {
    if (e && typeof e === 'object' && 'issues' in e) return NextResponse.json({ success: false, error: 'اطلاعات نامعتبر' }, { status: 400 })
    return NextResponse.json({ success: false, error: 'خطا در تغییر وضعیت' }, { status: 500 })
  }
}
