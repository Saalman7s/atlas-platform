import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { assignManualCard, CardInUseError, RangeFullError } from '@/bonyad/lib/hosting/services/card-service'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json().catch(() => null)
  const cardNumber = Number(body?.cardNumber)
  if (!Number.isInteger(cardNumber) || cardNumber <= 0) {
    return NextResponse.json({ success: false, error: 'شماره کارت نامعتبر است' }, { status: 400 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    const card = await assignManualCard(tenantId, event.id, id, cardNumber)
    return NextResponse.json({ success: true, data: card })
  } catch (e) {
    if (e instanceof CardInUseError) {
      return NextResponse.json({ success: false, error: e.message.replace('CARD_IN_USE: ', '') }, { status: 409 })
    }
    if (e instanceof RangeFullError) {
      return NextResponse.json({ success: false, error: e.message }, { status: 409 })
    }
    if (e instanceof Error && e.message.startsWith('NOT_FOUND:')) {
      return NextResponse.json({ success: false, error: e.message.replace('NOT_FOUND: ', '') }, { status: 404 })
    }
    const message = e instanceof Error ? e.message : 'خطا در تخصیص کارت'
    return NextResponse.json({ success: false, error: message }, { status: 409 })
  }
}
