import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

async function requireAdmin() {
  const session = await getServerSession(authOptions)
  if (!session) return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  const actor = await db.user.findUnique({ where: { id: session.user.id }, select: { isSuperuser: true, role: true } })
  if (!actor || (!actor.isSuperuser && actor.role !== 'admin')) return { response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  return { session }
}

export async function GET(req: NextRequest) {
  const access = await requireAdmin()
  if (access.response) return access.response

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
  const access = await requireAdmin()
  if (access.response) return access.response

  try {
    const body = await req.json()
    const { id, approvalStatus, accountStatus, role, adminNote, attendanceRecipients } = body
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    if (approvalStatus !== undefined && !['pending', 'approved', 'rejected'].includes(approvalStatus)) return NextResponse.json({ error: 'invalid approvalStatus' }, { status: 422 })
    if (accountStatus !== undefined && !['active', 'blocked', 'suspended'].includes(accountStatus)) return NextResponse.json({ error: 'invalid accountStatus' }, { status: 422 })
    if (role !== undefined && !['personal', 'guide', 'admin', 'coach'].includes(role)) return NextResponse.json({ error: 'invalid role' }, { status: 422 })
    if (adminNote !== undefined && (typeof adminNote !== 'string' || adminNote.length > 1000)) return NextResponse.json({ error: 'invalid adminNote' }, { status: 422 })
    if (attendanceRecipients !== undefined && (!Array.isArray(attendanceRecipients) || attendanceRecipients.some((x) => typeof x !== 'string'))) {
      return NextResponse.json({ error: 'invalid attendanceRecipients' }, { status: 422 })
    }

    const data: Record<string, unknown> = {}
    if (approvalStatus) data.approvalStatus = approvalStatus
    if (accountStatus) data.accountStatus = accountStatus
    if (role) data.role = role
    if (adminNote !== undefined) data.adminNote = adminNote
    if (approvalStatus === 'approved') data.reviewedAt = new Date()
    if (attendanceRecipients !== undefined) {
      const existing = await db.user.findUnique({ where: { id }, select: { profileData: true } })
      const prev = (existing?.profileData && typeof existing.profileData === 'object' && !Array.isArray(existing.profileData)) ? (existing.profileData as Record<string, unknown>) : {}
      data.profileData = { ...prev, attendanceRecipients }
    }

    const user = await db.user.update({ where: { id }, data })
    return NextResponse.json({ user: { id: user.id, approvalStatus: user.approvalStatus, accountStatus: user.accountStatus } })
  } catch (e) {
    console.error('Admin user update error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const access = await requireAdmin()
  if (access.response) return access.response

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
