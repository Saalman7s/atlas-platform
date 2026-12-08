import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ users: [] })

    const users = await mizbanDb.user.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      users: users.map((u) => ({
        id: u.id,
        fullName: u.fullName,
        username: u.username,
        role: u.role,
        modules: u.modules,
        active: u.active,
        createdAt: u.createdAt.toISOString(),
      })),
      tenantId: tenant.id,
    })
  } catch (e) {
    console.error('Users fetch error:', e)
    return NextResponse.json({ users: [], error: 'unavailable' }, { status: 503 })
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ error: 'tenant not found' }, { status: 400 })

    const body = await req.json()
    const { fullName, username, password, role, modules } = body
    if (!fullName?.trim() || !username?.trim() || !password) {
      return NextResponse.json({ error: 'required fields missing' }, { status: 400 })
    }

    const bcrypt = await import('bcryptjs')
    const passwordHash = await bcrypt.hash(password, 10)

    const user = await mizbanDb.user.create({
      data: {
        tenantId: tenant.id,
        fullName: fullName.trim(),
        username: username.trim(),
        passwordHash,
        role: (role ?? 'OPERATOR') as any,
        modules: modules ?? [],
      },
    })

    return NextResponse.json({ user: { id: user.id, username: user.username } }, { status: 201 })
  } catch (e) {
    console.error('User create error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
