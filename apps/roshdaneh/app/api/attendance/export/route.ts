import { NextResponse } from 'next/server'
import { getClubScope, canManageClub } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

function csvEscape(value: unknown): string {
  if (value == null) return ''
  const str = String(value)
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`
  return str
}

export async function GET(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const clubId = searchParams.get('clubId') || undefined
  const from = searchParams.get('from') || undefined
  const to = searchParams.get('to') || undefined

  // Validate dates
  const fromDate = from ? new Date(`${from}T00:00:00.000Z`) : null
  const toDate = to ? new Date(`${to}T23:59:59.999Z`) : null
  if (from && (!fromDate || Number.isNaN(fromDate.getTime()))) return NextResponse.json({ error: 'تاریخ شروع معتبر نیست.' }, { status: 422 })
  if (to && (!toDate || Number.isNaN(toDate.getTime()))) return NextResponse.json({ error: 'تاریخ پایان معتبر نیست.' }, { status: 422 })

  // Determine which clubs this user can export
  const clubs = await db.growthClub.findMany({
    where: {
      organizationId: scope.organizationId,
      ...(scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN' ? {} : {
        members: { some: { userId: scope.userId, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] } } },
      }),
      ...(clubId ? { id: clubId } : {}),
    },
    select: { id: true, name: true },
  })

  if (clubId && !clubs.some((c) => c.id === clubId)) {
    return NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد یا دسترسی ندارید.' }, { status: 403 })
  }

  // If a specific club requested, verify manage permission
  if (clubId) {
    const ok = await canManageClub(scope.userId, scope.organizationId, clubId, scope.role)
    if (!ok) return NextResponse.json({ error: 'فقط مدیر یا مالک باشگاه می‌تواند خروجی بگیرد.' }, { status: 403 })
  }

  const clubIds = clubs.map((c) => c.id)
  const clubNameById = new Map(clubs.map((c) => [c.id, c.name]))

  const sessions = await db.growthClubAttendanceSession.findMany({
    where: {
      organizationId: scope.organizationId,
      clubId: { in: clubIds },
      ...(fromDate || toDate ? { sessionDate: { ...(fromDate ? { gte: fromDate } : {}), ...(toDate ? { lte: toDate } : {}) } } : {}),
    },
    orderBy: [{ clubId: 'asc' }, { sessionDate: 'asc' }],
    select: {
      id: true, clubId: true, title: true, sessionDate: true,
      records: {
        select: { status: true, lateMinutes: true, note: true, membership: { select: { user: { select: { name: true } } } } },
      },
    },
  })

  const header = ['باشگاه', 'عنوان جلسه', 'تاریخ جلسه', 'نام عضو', 'وضعیت', 'تأخیر (دقیقه)', 'یادداشت']
  const rows: string[] = [header.join(',')]

  const statusLabel: Record<string, string> = { PRESENT: 'حاضر', ABSENT: 'غایب', LATE: 'با تأخیر', EXCUSED: 'موجه' }

  for (const session of sessions) {
    const clubName = clubNameById.get(session.clubId) ?? session.clubId
    const dateStr = session.sessionDate.toISOString().slice(0, 10)
    for (const record of session.records) {
      rows.push([
        csvEscape(clubName),
        csvEscape(session.title),
        csvEscape(dateStr),
        csvEscape(record.membership.user.name),
        csvEscape(statusLabel[record.status] ?? record.status),
        csvEscape(record.lateMinutes ?? ''),
        csvEscape(record.note ?? ''),
      ].join(','))
    }
  }

  const csv = '\uFEFF' + rows.join('\r\n') + '\r\n'
  const filename = `attendance-${clubId ?? 'all'}-${from ?? 'start'}-${to ?? 'end'}.csv`

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
