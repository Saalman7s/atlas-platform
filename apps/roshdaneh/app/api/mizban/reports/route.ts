import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ report: null })

    const event = await mizbanDb.event.findFirst({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
    })
    if (!event) return NextResponse.json({ report: null })

    const [persons, deposits, entries, vehicles] = await Promise.all([
      mizbanDb.person.count({ where: { tenantId: tenant.id, eventId: event.id } }),
      mizbanDb.deposit.count({ where: { tenantId: tenant.id, eventId: event.id } }),
      mizbanDb.entryLog.count({ where: { tenantId: tenant.id, eventId: event.id } }),
      mizbanDb.vehicle.count({ where: { tenantId: tenant.id, eventId: event.id } }),
    ])

    const guests = await mizbanDb.person.count({ where: { tenantId: tenant.id, eventId: event.id, personType: 'GUEST' } })
    const khadems = await mizbanDb.person.count({ where: { tenantId: tenant.id, eventId: event.id, personType: 'KHADEM' } })

    return NextResponse.json({
      report: {
        eventName: event.name,
        persons,
        guests,
        khadems,
        deposits,
        entries,
        vehicles,
      },
      tenantId: tenant.id,
      eventId: event.id,
    })
  } catch (e) {
    console.error('Reports fetch error:', e)
    return NextResponse.json({ report: null, error: 'unavailable' }, { status: 503 })
  }
}
