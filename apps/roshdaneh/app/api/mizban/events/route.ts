import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ events: [] })

    const events = await mizbanDb.event.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { persons: true } } },
    })

    return NextResponse.json({
      events: events.map((e) => ({
        id: e.id,
        title: e.name,
        date: e.startDate.toISOString().slice(0, 10),
        time: e.breakfastStart ?? '00:00',
        location: tenant.name,
        capacity: e.cardEnd - e.cardStart + 1,
        registered: e._count.persons,
        status: e.status === 'ACTIVE' ? 'active' : e.status === 'CLOSED' ? 'completed' : 'cancelled',
      })),
      tenantId: tenant.id,
    })
  } catch (e) {
    console.error('Events fetch error:', e)
    return NextResponse.json({ events: [], error: 'unavailable' }, { status: 503 })
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ error: 'tenant not found' }, { status: 400 })

    const body = await req.json()
    const { title, date, time, location, capacity } = body
    if (!title?.trim()) return NextResponse.json({ error: 'title required' }, { status: 400 })

    const startDate = date ? new Date(date) : new Date()
    const cardStart = 100
    const cardEnd = cardStart + (Number(capacity) || 50) - 1

    const event = await mizbanDb.event.create({
      data: {
        tenantId: tenant.id,
        name: title.trim(),
        startDate,
        endDate: new Date(startDate.getTime() + 86400000),
        cardStart,
        cardEnd,
        status: 'ACTIVE',
      },
    })

    return NextResponse.json({ event: { id: event.id, title: event.name } }, { status: 201 })
  } catch (e) {
    console.error('Event create error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { id, status } = body
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const newStatus = status === 'completed' ? 'CLOSED' : status === 'cancelled' ? 'DRAFT' : 'ACTIVE'
    const event = await mizbanDb.event.update({
      where: { id },
      data: { status: newStatus as any },
    })
    return NextResponse.json({ event })
  } catch (e) {
    console.error('Event update error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
