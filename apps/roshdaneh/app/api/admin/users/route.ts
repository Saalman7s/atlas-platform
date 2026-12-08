import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status') ?? undefined
    const search = searchParams.get('search') ?? undefined

    const where: Record<string, unknown> = {}
    if (status) where.approvalStatus = status
    if (search) where.OR = [
      { username: { contains: search, mode: 'insensitive' } },
      { displayName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ]

    const users = await db.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
    })

    return NextResponse.json({
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        displayName: u.displayName,
        phone: u.phone,
        role: u.role,
        requestedRole: u.requestedRole,
        approvalStatus: u.approvalStatus,
        accountStatus: u.accountStatus,
        isSuperuser: u.isSuperuser,
        profileData: u.profileData,
        reviewIssues: u.reviewIssues,
        createdAt: u.createdAt.toISOString(),
      })),
    })
  } catch (e) {
    console.error('Admin users fetch error:', e)
    return NextResponse.json({ users: [], error: 'unavailable' }, { status: 503 })
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { id, approvalStatus, accountStatus, role, adminNote } = body
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const data: Record<string, unknown> = {}
    if (approvalStatus) data.approvalStatus = approvalStatus
    if (accountStatus) data.accountStatus = accountStatus
    if (role) data.role = role
    if (adminNote !== undefined) data.adminNote = adminNote
    if (approvalStatus === 'approved') data.reviewedAt = new Date()

    const user = await db.user.update({ where: { id }, data })
    return NextResponse.json({ user: { id: user.id, approvalStatus: user.approvalStatus, accountStatus: user.accountStatus } })
  } catch (e) {
    console.error('Admin user update error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    await db.user.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('Admin user delete error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
