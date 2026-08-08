import { NextResponse } from 'next/server'
import { getTenantScope } from '@/lib/tenant-scope'
import { getActiveEvent } from '@/lib/services/event-service'
import { getEventStats } from '@/lib/services/stats-service'

export async function GET() {
  const { tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: true, data: null })

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: null })

  const stats = await getEventStats(tenantId, event.id)
  return NextResponse.json({ success: true, data: stats })
}
