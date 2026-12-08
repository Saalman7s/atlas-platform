import { NextResponse } from 'next/server'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { getPlannedAttendance } from '@/bonyad/lib/hosting/services/stats-service'

export async function GET() {
  const { tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: true, data: null })

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: null })

  const data = await getPlannedAttendance(tenantId, event.id)
  return NextResponse.json({ success: true, data })
}
