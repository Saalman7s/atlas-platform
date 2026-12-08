import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { assignCardsForGroup, RangeFullError } from '@/bonyad/lib/hosting/services/card-service'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    const result = await assignCardsForGroup(tenantId, event.id, id)
    return NextResponse.json({ success: true, data: result })
  } catch (e) {
    if (e instanceof RangeFullError) {
      return NextResponse.json({ success: false, error: e.message }, { status: 409 })
    }
    return NextResponse.json({ success: false, error: 'گروه یافت نشد' }, { status: 404 })
  }
}
