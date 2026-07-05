import { NextRequest, NextResponse } from 'next/server'
import { getTenantScope } from '@/lib/tenant-scope'
import { getActiveEvent } from '@/lib/services/event-service'
import { listPersons } from '@/lib/services/stats-service'
import { PersonStatus } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: true, data: { items: [], total: 0 } })

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: { items: [], total: 0 } })

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') ?? undefined
  const statusParam = searchParams.get('status')
  const status = statusParam && statusParam in PersonStatus ? (statusParam as PersonStatus) : undefined
  const page = Math.max(1, Number(searchParams.get('page') ?? 1))
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get('pageSize') ?? 10)))

  const result = await listPersons(tenantId, event.id, { search, status, page, pageSize })
  return NextResponse.json({ success: true, data: result })
}
