import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ departments: [] })

    const departments = await mizbanDb.khademDepartment.findMany({
      where: { tenantId: tenant.id, active: true },
      include: { supervisor: true, _count: { select: { khadems: true } } },
      orderBy: { createdAt: 'asc' },
    })

    return NextResponse.json({
      departments: departments.map((d) => ({
        id: d.id,
        name: d.name,
        supervisor: d.supervisor?.firstName ?? null,
        count: d._count.khadems,
        parentId: d.parentId,
      })),
      tenantId: tenant.id,
    })
  } catch (e) {
    console.error('Khadem departments fetch error:', e)
    return NextResponse.json({ departments: [], error: 'unavailable' }, { status: 503 })
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ error: 'tenant not found' }, { status: 400 })

    const body = await req.json()
    const { name, parentId } = body
    if (!name?.trim()) return NextResponse.json({ error: 'name required' }, { status: 400 })

    const dept = await mizbanDb.khademDepartment.create({
      data: { tenantId: tenant.id, name: name.trim(), parentId: parentId || null },
    })
    return NextResponse.json({ department: dept }, { status: 201 })
  } catch (e) {
    console.error('Khadem department create error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
