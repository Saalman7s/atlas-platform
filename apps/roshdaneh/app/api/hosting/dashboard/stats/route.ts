import { NextResponse } from 'next/server'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { getEventStats, getCapacityStatus } from '@/bonyad/lib/hosting/services/stats-service'

export async function GET() {
  const { tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: true, data: null })

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: null })

  const [stats, capacity] = await Promise.all([
    getEventStats(tenantId, event.id),
    getCapacityStatus(tenantId, event.id),
  ])
  return NextResponse.json({ success: true, data: { ...stats, capacity } })
}
