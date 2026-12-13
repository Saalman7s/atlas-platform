import { NextResponse } from 'next/server'
import { canReviewAttendanceExcuse, getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { logAttendanceAudit } from '@/lib/attendance-audit'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const { id } = await params
  const body = await request.json().catch(() => null)
  const action = body?.action // 'approve' | 'reject'
  const reviewNote = (body?.reviewNote ?? '').trim() || null

  if (action !== 'approve' && action !== 'reject') return NextResponse.json({ error: 'عملیات نامعتبر.' }, { status: 422 })

  const excuse = await db.attendanceExcuseRequest.findUnique({ where: { id }, select: { id: true, organizationId: true, clubId: true, sessionId: true, membershipId: true, status: true, membership: { select: { userId: true, user: { select: { name: true } } } } } })
  if (!excuse || excuse.organizationId !== scope.organizationId) return NextResponse.json({ error: 'درخواست پیدا نشد.' }, { status: 404 })
  if (excuse.status !== 'PENDING') return NextResponse.json({ error: 'درخواست قبلاً بررسی شده است.' }, { status: 409 })

  const ok = canReviewAttendanceExcuse(scope, excuse.clubId, action, excuse.membership.userId)
  if (!ok) return NextResponse.json({ error: 'فقط مدیر یا مالک باشگاه می‌تواند بررسی کند.' }, { status: 403 })

  const newStatus = action === 'approve' ? 'APPROVED' : 'REJECTED'
  const updated = await db.attendanceExcuseRequest.update({
    where: { id },
    data: { status: newStatus, reviewedById: scope.userId, reviewedAt: new Date(), reviewNote },
  })

  // On approve, mark the attendance record as EXCUSED if session exists.
  if (action === 'approve' && excuse.sessionId) {
    await db.growthClubAttendanceRecord.updateMany({
      where: { sessionId: excuse.sessionId, membershipId: excuse.membershipId },
      data: { status: 'EXCUSED', lateMinutes: null },
    })
  }

  void logAttendanceAudit({ organizationId: excuse.organizationId, clubId: excuse.clubId, sessionId: excuse.sessionId, actorId: scope.userId, action: action === 'approve' ? 'EXCUSE_APPROVE' : 'EXCUSE_REJECT', details: { requestId: id, userName: excuse.membership.user.name, reviewNote } })
  return NextResponse.json({ request: updated })
}
