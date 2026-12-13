import { NextResponse } from 'next/server'
import { canReviewAttendanceExcuse, clubAccessWhere, getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { logAttendanceAudit } from '@/lib/attendance-audit'

export async function PATCH(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const body = await request.json().catch(() => null)
  const ids: string[] = Array.isArray(body?.ids) ? body.ids : []
  const action = body?.action
  const reviewNote = (body?.reviewNote ?? '').trim() || null

  if (ids.length === 0 || ids.length > 100) return NextResponse.json({ error: 'تعداد درخواست‌ها نامعتبر است.' }, { status: 422 })
  if (action !== 'approve' && action !== 'reject') return NextResponse.json({ error: 'عملیات نامعتبر.' }, { status: 422 })

  const excuses = await db.attendanceExcuseRequest.findMany({
    where: { id: { in: ids }, organizationId: scope.organizationId, status: 'PENDING', club: clubAccessWhere(scope, { action, resource: 'attendance-excuse' }) },
    select: { id: true, clubId: true, sessionId: true, membershipId: true, membership: { select: { userId: true, user: { select: { name: true } } } } },
  })

  let updated = 0
  const newStatus = action === 'approve' ? 'APPROVED' : 'REJECTED'
  for (const excuse of excuses) {
    if (!canReviewAttendanceExcuse(scope, excuse.clubId, action, excuse.membership.userId)) continue
    await db.attendanceExcuseRequest.update({ where: { id: excuse.id }, data: { status: newStatus, reviewedById: scope.userId, reviewedAt: new Date(), reviewNote } })
    if (action === 'approve' && excuse.sessionId) {
      await db.growthClubAttendanceRecord.updateMany({ where: { sessionId: excuse.sessionId, membershipId: excuse.membershipId }, data: { status: 'EXCUSED', lateMinutes: null } })
    }
    void logAttendanceAudit({ organizationId: scope.organizationId, clubId: excuse.clubId, sessionId: excuse.sessionId, actorId: scope.userId, action: action === 'approve' ? 'EXCUSE_APPROVE' : 'EXCUSE_REJECT', details: { requestId: excuse.id, userName: excuse.membership.user.name, bulk: true } })
    updated += 1
  }

  return NextResponse.json({ updated })
}