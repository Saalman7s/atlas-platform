import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    // Get first tenant and active event
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ deposits: [], total: 0 })

    const event = await mizbanDb.event.findFirst({
      where: { tenantId: tenant.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    })
    if (!event) return NextResponse.json({ deposits: [], total: 0 })

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status') ?? undefined
    const search = searchParams.get('search') ?? undefined
    const page = Math.max(1, Number(searchParams.get('page') ?? 1))
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get('pageSize') ?? 10)))

    const where: Record<string, unknown> = { tenantId: tenant.id, eventId: event.id }
    if (status) where.status = status
    if (search) where.depositorName = { contains: search, mode: 'insensitive' }

    const [deposits, total] = await Promise.all([
      mizbanDb.deposit.findMany({
        where,
        include: { items: true },
        orderBy: { storedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      mizbanDb.deposit.count({ where }),
    ])

    return NextResponse.json({ deposits, total, page, pageSize, eventId: event.id, tenantId: tenant.id })
  } catch (e) {
    console.error('Deposits fetch error:', e)
    return NextResponse.json({ deposits: [], total: 0, error: 'unavailable' }, { status: 503 })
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
    const { depositorName, depositorNc, phone, items, note } = body

    if (!depositorName?.trim()) {
      return NextResponse.json({ error: 'depositorName is required' }, { status: 400 })
    }

    // Get next receipt number
    const lastDeposit = await mizbanDb.deposit.findFirst({
      where: { eventId: event.id },
      orderBy: { receiptNumber: 'desc' },
      select: { receiptNumber: true },
    })
    const receiptNumber = (lastDeposit?.receiptNumber ?? 0) + 1

    const deposit = await mizbanDb.deposit.create({
      data: {
        tenantId: tenant.id,
        eventId: event.id,
        receiptNumber,
        depositorName: depositorName.trim(),
        depositorNc: depositorNc || null,
        phone: phone || null,
        storedById: session.user.id,
        note: note || null,
        items: {
          create: (items ?? []).map((item: { title: string; quantity?: number; note?: string }) => ({
            title: item.title,
            quantity: item.quantity ?? 1,
            note: item.note || null,
          })),
        },
      },
      include: { items: true },
    })

    return NextResponse.json({ deposit }, { status: 201 })
  } catch (e) {
    console.error('Deposit create error:', e)
    return NextResponse.json({ error: 'failed to create deposit' }, { status: 500 })
  }
}
