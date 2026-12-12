import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ guests: [], groups: [] })

    const event = await mizbanDb.event.findFirst({
      where: { tenantId: tenant.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    })
    if (!event) return NextResponse.json({ guests: [], groups: [] })

    const [guests, groups] = await Promise.all([
      mizbanDb.person.findMany({
        where: { tenantId: tenant.id, eventId: event.id, personType: 'GUEST' },
        include: { group: true },
        orderBy: { lastName: 'asc' },
      }),
      mizbanDb.group.findMany({
        where: { tenantId: tenant.id, eventId: event.id },
        include: { _count: { select: { members: true } } },
        orderBy: { code: 'asc' },
      }),
    ])

    return NextResponse.json({
      guests: guests.map((g) => ({
        id: g.id,
        name: `${g.firstName} ${g.lastName}`,
        gender: g.gender,
        status: g.status,
        groupName: g.group ? `گروه ${g.group.code}` : null,
        mobile: g.mobile,
      })),
      groups: groups.map((g) => ({
        id: g.id,
        code: g.code,
        memberCount: g._count.members,
        note: g.note,
      })),
      tenantId: tenant.id,
      eventId: event.id,
    })
  } catch (e) {
    console.error('Guests fetch error:', e)
    return NextResponse.json({ guests: [], groups: [], error: 'unavailable' }, { status: 503 })
  }
}
