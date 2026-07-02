import { NextResponse } from 'next/server'
import { getTenantScope } from '@/lib/tenant-scope'
import { getActiveEvent } from '@/lib/services/event-service'

export async function GET() {
  const { tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: true, data: null })

  const event = await getActiveEvent(tenantId)
  return NextResponse.json({ success: true, data: event })
}
