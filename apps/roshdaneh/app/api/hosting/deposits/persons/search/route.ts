import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { getSettings } from '@/bonyad/lib/hosting/services/settings-service'
import { searchPresentPersons } from '@/bonyad/lib/hosting/services/person-service'

export async function GET(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.DEPOSIT)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const settings = await getSettings(tenantId)
  if (!settings.enableDeposits) {
    return NextResponse.json({ success: false, error: 'ماژول امانات برای این مستأجر فعال نیست' }, { status: 400 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: [] })

  const searchParams = new URL(req.url).searchParams
  const q = searchParams.get('q') ?? ''
  const groupId = searchParams.get('groupId') ?? undefined
  const items = await searchPresentPersons(tenantId, event.id, q, groupId)
  return NextResponse.json({ success: true, data: items })
}
