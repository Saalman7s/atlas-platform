import { NextRequest, NextResponse } from 'next/server'
import { getLegacyMizbanAccess } from '@/lib/mizban-current-user'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET() {
  const access = await getLegacyMizbanAccess()
  if ('error' in access) return NextResponse.json({ error: access.error }, { status: access.status })

  try {
    const { tenant } = access
    if (!tenant) return NextResponse.json({ stats: null })

    const event = await mizbanDb.event.findFirst({
      where: { tenantId: tenant.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    })

    const [depositCount, storedCount, returnedCount, personCount, khademCount, vehicleCount] = await Promise.all([
      event ? mizbanDb.deposit.count({ where: { tenantId: tenant.id, eventId: event.id } }) : 0,
      event ? mizbanDb.deposit.count({ where: { tenantId: tenant.id, eventId: event.id, status: 'STORED' } }) : 0,
      event ? mizbanDb.deposit.count({ where: { tenantId: tenant.id, eventId: event.id, status: 'RETURNED' } }) : 0,
      mizbanDb.person.count({ where: { tenantId: tenant.id } }),
      mizbanDb.person.count({ where: { tenantId: tenant.id, personType: 'KHADEM' } }),
      mizbanDb.vehicle.count({ where: { tenantId: tenant.id } }),
    ])

    return NextResponse.json({
      tenant: { id: tenant.id, name: tenant.name },
      event: event ? { id: event.id, name: event.name, status: event.status } : null,
      stats: {
        deposits: depositCount,
        stored: storedCount,
        returned: returnedCount,
        persons: personCount,
        khadems: khademCount,
        vehicles: vehicleCount,
      },
    })
  } catch (e) {
    console.error('Overview error:', e)
    return NextResponse.json({ stats: null, error: 'unavailable' }, { status: 503 })
  }
}
