import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ pending: [] })

    const event = await mizbanDb.event.findFirst({
      where: { tenantId: tenant.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    })
    if (!event) return NextResponse.json({ pending: [] })

    const pending = await mizbanDb.person.findMany({
      where: { tenantId: tenant.id, eventId: event.id, status: 'REGISTERED' },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      pending: pending.map((p) => ({
        id: p.id,
        name: `${p.firstName} ${p.lastName}`,
        gender: p.gender,
        nationalCode: p.nationalCode,
        mobile: p.mobile,
        status: p.status,
      })),
      tenantId: tenant.id,
      eventId: event.id,
    })
  } catch (e) {
    console.error('Register fetch error:', e)
    return NextResponse.json({ pending: [], error: 'unavailable' }, { status: 503 })
  }
}

export async function POST(req: NextRequest) {
  // Public registration (no auth required)
  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ error: 'tenant not found' }, { status: 400 })

    const event = await mizbanDb.event.findFirst({
      where: { tenantId: tenant.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    })
    if (!event) return NextResponse.json({ error: 'no active event' }, { status: 400 })

    const body = await req.json()
    const { firstName, lastName, gender, nationalCode, mobile } = body
    if (!firstName?.trim() || !lastName?.trim()) {
      return NextResponse.json({ error: 'name required' }, { status: 400 })
    }

    const person = await mizbanDb.person.create({
      data: {
        tenantId: tenant.id,
        eventId: event.id,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gender: (gender === 'FEMALE' ? 'FEMALE' : 'MALE') as any,
        nationalCode: nationalCode || null,
        mobile: mobile || null,
        status: 'REGISTERED',
        createdById: 'public',
      },
    })

    return NextResponse.json({ person: { id: person.id } }, { status: 201 })
  } catch (e) {
    console.error('Register create error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
