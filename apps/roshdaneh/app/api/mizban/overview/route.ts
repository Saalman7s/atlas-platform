import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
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
