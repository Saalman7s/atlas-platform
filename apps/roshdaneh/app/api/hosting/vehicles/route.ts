// Source: apps/mizban/app/api/hosting/dashboard/persons/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { VehicleType } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { searchVehicles, isVehicleSortField } from '@/bonyad/lib/hosting/services/vehicle-service'

export async function GET(req: NextRequest) {
  const { tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: true, data: { items: [], total: 0 } })

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: { items: [], total: 0 } })

  const { searchParams } = new URL(req.url)
  const typeParam = searchParams.get('type')
  const type = typeParam && typeParam in VehicleType ? (typeParam as VehicleType) : undefined
  const search = searchParams.get('search') ?? undefined
  const sortByParam = searchParams.get('sortBy')
  const sortBy = sortByParam && isVehicleSortField(sortByParam) ? sortByParam : undefined
  const sortOrder = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc'
  const page = Math.max(1, Number(searchParams.get('page') ?? 1))
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get('pageSize') ?? 10)))

  const result = await searchVehicles(tenantId, event.id, {
    type,
    carLeftDigits: searchParams.get('carLeftDigits') ?? undefined,
    carLetter: searchParams.get('carLetter') ?? undefined,
    carRightDigits: searchParams.get('carRightDigits') ?? undefined,
    carRegionCode: searchParams.get('carRegionCode') ?? undefined,
    motoTopDigits: searchParams.get('motoTopDigits') ?? undefined,
    motoBottomDigits: searchParams.get('motoBottomDigits') ?? undefined,
    search,
    sortBy,
    sortOrder,
    page,
    pageSize,
  })
  return NextResponse.json({ success: true, data: result })
}
