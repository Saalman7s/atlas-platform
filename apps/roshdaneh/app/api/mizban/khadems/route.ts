import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ khadems: [] })

    const event = await mizbanDb.event.findFirst({
      where: { tenantId: tenant.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    })

    const khadems = await mizbanDb.person.findMany({
      where: { tenantId: tenant.id, personType: 'KHADEM', ...(event ? { eventId: event.id } : {}) },
      include: { khademDepartment: true },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      khadems: khadems.map((k) => ({
        id: k.id,
        name: `${k.firstName} ${k.lastName}`,
        phone: k.mobile ?? '',
        department: k.khademDepartment?.name ?? 'بدون بخش',
        present: k.presenceStatus === 'INSIDE',
        presenceStatus: k.presenceStatus,
      })),
      tenantId: tenant.id,
      eventId: event?.id,
    })
  } catch (e) {
    console.error('Khadems fetch error:', e)
    return NextResponse.json({ khadems: [], error: 'unavailable' }, { status: 503 })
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
    const { firstName, lastName, mobile, departmentId } = body
    if (!firstName?.trim() || !lastName?.trim()) {
      return NextResponse.json({ error: 'name required' }, { status: 400 })
    }

    const khadem = await mizbanDb.person.create({
      data: {
        tenantId: tenant.id,
        eventId: event.id,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gender: 'MALE',
        personType: 'KHADEM',
        mobile: mobile || null,
        khademDepartmentId: departmentId || null,
        createdById: session.user.id,
      },
    })

    return NextResponse.json({ khadem }, { status: 201 })
  } catch (e) {
    console.error('Khadem create error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { id, present } = body
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const khadem = await mizbanDb.person.update({
      where: { id },
      data: { presenceStatus: present ? 'INSIDE' : 'NOT_ENTERED' },
    })
    return NextResponse.json({ khadem })
  } catch (e) {
    console.error('Khadem update error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
