import { NextRequest, NextResponse } from 'next/server'
import { Module, PersonStatus } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { getGroupDetail } from '@/bonyad/lib/hosting/services/group-service'
import { getStoredDepositsByPersonIds, getDepositsByPersonIds } from '@/bonyad/lib/hosting/services/deposit-service'

/**
 * پیش‌فرض (بدون ?all=true): فقط قبض‌های STORED اعضای پذیرش‌شده — همانی که در دیالوگ خروج کامل
 * گروه برای هشدار تحویل امانات استفاده می‌شود (useGroupDeposits بدون آرگومان دوم).
 * با ?all=true: تاریخچه‌ی کامل امانات (هر وضعیت، هر عضو صرف‌نظر از وضعیت پذیرش) — برای کارت
 * امانات صفحه‌ی جزئیات گروه (useGroupDeposits(groupId, { all: true })).
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const all = new URL(req.url).searchParams.get('all') === 'true'
  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: { items: [] } })

  const group = await getGroupDetail(tenantId, event.id, id)
  if (!group) return NextResponse.json({ success: false, error: 'گروه یافت نشد' }, { status: 404 })

  if (all) {
    const personIds = group.members.map((m) => m.id)
    const items = await getDepositsByPersonIds(tenantId, event.id, personIds)
    return NextResponse.json({ success: true, data: { items } })
  }

  const personIds = group.members.filter((m) => m.status === PersonStatus.ADMITTED).map((m) => m.id)
  const items = await getStoredDepositsByPersonIds(tenantId, event.id, personIds)
  return NextResponse.json({ success: true, data: { items } })
}
