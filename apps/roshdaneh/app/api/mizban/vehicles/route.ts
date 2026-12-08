import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ vehicles: [] })

    const event = await mizbanDb.event.findFirst({
      where: { tenantId: tenant.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    })
    if (!event) return NextResponse.json({ vehicles: [] })

    const vehicles = await mizbanDb.vehicle.findMany({
      where: { tenantId: tenant.id, eventId: event.id },
      include: { group: true },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      vehicles: vehicles.map((v) => ({
        id: v.id,
        type: v.type,
        groupCode: v.group?.code ?? null,
        plate: v.type === 'CAR'
          ? `${v.carLeftDigits ?? ''} ${v.carLetter ?? ''} ${v.carRightDigits ?? ''} ${v.carRegionCode ?? ''}`.trim()
          : `${v.motoTopDigits ?? ''} ${v.motoBottomDigits ?? ''}`.trim(),
        note: v.note,
      })),
      tenantId: tenant.id,
      eventId: event.id,
    })
  } catch (e) {
    console.error('Vehicles fetch error:', e)
    return NextResponse.json({ vehicles: [], error: 'unavailable' }, { status: 503 })
  }
}
