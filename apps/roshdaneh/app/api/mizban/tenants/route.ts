import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenants = await mizbanDb.tenant.findMany({
      include: { settings: true, _count: { select: { events: true, users: true } } },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      tenants: tenants.map((t) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        city: t.city,
        venueType: t.venueType,
        active: t.active,
        eventsCount: t._count.events,
        usersCount: t._count.users,
      })),
    })
  } catch (e) {
    console.error('Tenants fetch error:', e)
    return NextResponse.json({ tenants: [], error: 'unavailable' }, { status: 503 })
  }
}
