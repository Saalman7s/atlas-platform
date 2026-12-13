import { NextRequest, NextResponse } from 'next/server'
import { getLegacyMizbanAccess } from '@/lib/mizban-current-user'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const access = await getLegacyMizbanAccess()
  if ('error' in access) return NextResponse.json({ error: access.error }, { status: access.status })

  try {
    const { tenant } = access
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
  const access = await getLegacyMizbanAccess()
  if ('error' in access) return NextResponse.json({ error: access.error }, { status: access.status })
  try {
    const { tenant } = access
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
        createdById: access.user.id,
      },
    })

    return NextResponse.json({ person: { id: person.id } }, { status: 201 })
  } catch (e) {
    console.error('Register create error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
