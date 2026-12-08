import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { issueKhademCard, RangeFullError } from '@/bonyad/lib/hosting/services/card-service'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    const card = await issueKhademCard(tenantId, event.id, id)
    return NextResponse.json({ success: true, data: card }, { status: 201 })
  } catch (error) {
    if (error instanceof RangeFullError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 409 })
    }
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'خطا' }, { status: 400 })
  }
}
