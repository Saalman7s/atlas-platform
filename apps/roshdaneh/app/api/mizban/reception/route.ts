import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ persons: [], stats: {} })

    const event = await mizbanDb.event.findFirst({
      where: { tenantId: tenant.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    })
    if (!event) return NextResponse.json({ persons: [], stats: {} })

    const persons = await mizbanDb.person.findMany({
      where: { tenantId: tenant.id, eventId: event.id, personType: 'GUEST' },
      include: { group: true },
      orderBy: { createdAt: 'desc' },
    })

    const stats = {
      total: persons.length,
      registered: persons.filter((p) => p.status === 'REGISTERED' || p.status === 'TENTATIVE').length,
      admitted: persons.filter((p) => p.status === 'ADMITTED').length,
      exited: persons.filter((p) => p.status === 'EXITED').length,
    }

    return NextResponse.json({
      persons: persons.map((p) => ({
        id: p.id,
        name: `${p.firstName} ${p.lastName}`,
        gender: p.gender,
        groupCode: p.group?.code ?? null,
        status: p.status,
        presenceStatus: p.presenceStatus,
      })),
      stats,
      tenantId: tenant.id,
      eventId: event.id,
    })
  } catch (e) {
    console.error('Reception fetch error:', e)
    return NextResponse.json({ persons: [], stats: {}, error: 'unavailable' }, { status: 503 })
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { id, status } = body
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const person = await mizbanDb.person.update({
      where: { id },
      data: { status: status as any },
    })
    return NextResponse.json({ person })
  } catch (e) {
    console.error('Reception update error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
