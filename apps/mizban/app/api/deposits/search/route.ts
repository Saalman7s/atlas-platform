import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/db'
import { getTenantScope } from '@/lib/tenant-scope'
import { searchDepositSchema } from '@/lib/validations/deposit'
import { getActiveEvent } from '@/lib/services/event-service'
import { searchStoredDeposits } from '@/lib/services/deposit-service'

// شماره کارت/کد ملی هرگز در query نمی‌آید؛ به همین دلیل جست‌وجو با POST + body انجام می‌شود.
export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.DEPOSIT) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = searchDepositSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  const deposits = await searchStoredDeposits(tenantId, event.id, parsed.data.query)
  return NextResponse.json({ success: true, data: deposits })
}
