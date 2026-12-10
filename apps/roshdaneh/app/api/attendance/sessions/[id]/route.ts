import { getClubScope, canManageClub } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { logAttendanceAudit } from '@/lib/attendance-audit'

const recordSchema = z.object({
  membershipId: z.string().min(1).max(100),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
  lateMinutes: z.number().int().min(1).max(480).nullable().optional(),
  arrivalTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  note: z.string().trim().max(300).optional(),
})

const patchSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  version: z.number().int().min(1).optional(),
  records: z.array(recordSchema).min(1).max(500).optional(),
})

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { id } = await params
  const parsed = patchSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات معتبر نیست.' }, { status: 422 })
  const value = parsed.data

  const session = await db.growthClubAttendanceSession.findUnique({ where: { id }, select: { id: true, clubId: true, organizationId: true, version: true, title: true, sessionDate: true, startTime: true, records: { select: { id: true, membershipId: true, status: true, lateMinutes: true, arrivalTime: true, note: true } } } })
  if (!session || session.organizationId !== scope.organizationId) return NextResponse.json({ error: 'جلسه پیدا نشد.' }, { status: 404 })
  if (!await canManageClub(scope.userId, scope.organizationId, session.clubId, scope.role)) return NextResponse.json({ error: 'فقط مدیر یا مالک باشگاه می‌تواند ویرایش کند.' }, { status: 403 })
  if (value.version != null && value.version !== session.version) {
    return NextResponse.json({ error: 'این جلسه توسط شخص دیگری تغییر یافته است. لطفاً صفحه را تازه‌سازی کنید.', conflict: true, serverSession: session }, { status: 409 })
  }

  const data: Record<string, unknown> = {}
  if (value.title) data.title = value.title
  if (value.sessionDate) {
    const date = new Date(`${value.sessionDate}T00:00:00.000Z`)
    if (Number.isNaN(date.getTime())) return NextResponse.json({ error: 'تاریخ معتبر نیست.' }, { status: 422 })
    data.sessionDate = date
  }
  if (value.startTime) data.startTime = value.startTime
  if (value.records) {
    const roster = await db.growthClubMember.findMany({ where: { clubId: session.clubId, status: 'ACTIVE' }, select: { id: true } })
    const allowed = new Set(roster.map((m) => m.id))
    if (roster.length !== value.records.length || value.records.some((r) => !allowed.has(r.membershipId))) {
      return NextResponse.json({ error: 'فهرست اعضا تغییر کرده است؛ فهرست را تازه‌سازی کنید و همهٔ اعضای فعال را ثبت کنید.' }, { status: 409 })
    }
    const startTime = value.startTime ?? (await db.growthClubAttendanceSession.findUnique({ where: { id }, select: { startTime: true } }))?.startTime
    const toMinutes = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
    // Replace records: delete existing, create new
    await db.growthClubAttendanceRecord.deleteMany({ where: { sessionId: id } })
    data.records = { create: value.records.map((r) => {
      let lateMinutes = r.status === 'LATE' ? (r.lateMinutes ?? null) : null
      if (r.status === 'LATE' && r.arrivalTime && startTime) {
        const diff = toMinutes(r.arrivalTime) - toMinutes(startTime)
        if (diff > 0) lateMinutes = diff
      }
      return { membershipId: r.membershipId, status: r.status, lateMinutes, arrivalTime: r.status === 'LATE' ? (r.arrivalTime ?? null) : null, note: r.note || null }
    }) }
  }

  data.version = session.version + 1
  const updated = await db.growthClubAttendanceSession.update({ where: { id }, data, select: { id: true, title: true, sessionDate: true, version: true } })
  void logAttendanceAudit({ organizationId: session.organizationId, clubId: session.clubId, sessionId: id, actorId: scope.userId, action: 'UPDATE', details: { fields: Object.keys(data) } })
  return NextResponse.json({ session: updated })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { id } = await params
  const session = await db.growthClubAttendanceSession.findUnique({ where: { id }, select: { id: true, clubId: true, organizationId: true } })
  if (!session || session.organizationId !== scope.organizationId) return NextResponse.json({ error: 'جلسه پیدا نشد.' }, { status: 404 })
  if (!await canManageClub(scope.userId, scope.organizationId, session.clubId, scope.role)) return NextResponse.json({ error: 'فقط مدیر یا مالک باشگاه می‌تواند حذف کند.' }, { status: 403 })
  await db.growthClubAttendanceSession.delete({ where: { id } })
  void logAttendanceAudit({ organizationId: session.organizationId, clubId: session.clubId, sessionId: id, actorId: scope.userId, action: 'DELETE' })
  return NextResponse.json({ ok: true })
}
