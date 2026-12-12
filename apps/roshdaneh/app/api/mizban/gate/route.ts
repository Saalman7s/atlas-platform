import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ entries: [] })

    const event = await mizbanDb.event.findFirst({
      where: { tenantId: tenant.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    })
    if (!event) return NextResponse.json({ entries: [] })

    const entries = await mizbanDb.entryLog.findMany({
      where: { tenantId: tenant.id, eventId: event.id },
      include: { person: true },
      orderBy: { enteredAt: 'desc' },
      take: 100,
    })

    return NextResponse.json({
      entries: entries.map((e) => ({
        id: e.id,
        cardNumber: e.cardNumber,
        personName: e.person ? `${e.person.firstName} ${e.person.lastName}` : 'نامشخص',
        direction: e.direction,
        enteredAt: e.enteredAt.toISOString(),
      })),
      tenantId: tenant.id,
      eventId: event.id,
    })
  } catch (e) {
    console.error('Gate fetch error:', e)
    return NextResponse.json({ entries: [], error: 'unavailable' }, { status: 503 })
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ error: 'tenant not found' }, { status: 400 })

    const event = await mizbanDb.event.findFirst({
      where: { tenantId: tenant.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    })
    if (!event) return NextResponse.json({ error: 'no active event' }, { status: 400 })

    const body = await req.json()
    const { cardNumber, direction } = body

    const card = await mizbanDb.card.findUnique({
      where: { eventId_number: { eventId: event.id, number: Number(cardNumber) } },
      include: { person: true },
    })
    if (!card) return NextResponse.json({ error: 'card not found' }, { status: 404 })

    const entry = await mizbanDb.entryLog.create({
      data: {
        tenantId: tenant.id,
        eventId: event.id,
        cardId: card.id,
        cardNumber: card.number,
        personId: card.personId ?? undefined,
        operatorId: session.user.id,
        direction: (direction === 'OUT' ? 'OUT' : 'IN') as any,
      },
    })

    return NextResponse.json({ entry, personName: card.person ? `${card.person.firstName} ${card.person.lastName}` : null }, { status: 201 })
  } catch (e) {
    console.error('Gate entry error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
