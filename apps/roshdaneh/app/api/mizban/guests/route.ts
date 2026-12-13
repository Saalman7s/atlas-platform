import { NextRequest, NextResponse } from 'next/server'
import { getLegacyMizbanAccess } from '@/lib/mizban-current-user'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const access = await getLegacyMizbanAccess()
  if ('error' in access) return NextResponse.json({ error: access.error }, { status: access.status })

  try {
    const { tenant } = access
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
