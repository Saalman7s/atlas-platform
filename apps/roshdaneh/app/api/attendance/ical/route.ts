import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

function icsDate(d: Date) { return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z' }

export async function GET(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'دسترسی لازم است.' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const clubId = searchParams.get('clubId') ?? undefined

  const clubs = await db.growthClub.findMany({
    where: { organizationId: scope.organizationId, ...(clubId ? { id: clubId } : {}) },
    select: { id: true },
  })
  const clubIds = clubs.map((c) => c.id)

  const sessions = await db.growthClubAttendanceSession.findMany({
    where: { organizationId: scope.organizationId, clubId: { in: clubIds }, archivedAt: null },
    orderBy: { sessionDate: 'asc' },
    take: 200,
    select: { id: true, title: true, sessionDate: true, startTime: true, club: { select: { name: true } } },
  })

  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Roshdaneh//Attendance//FA', 'CALSCALE:GREGORIAN']
  for (const s of sessions) {
    const start = new Date(s.sessionDate)
    if (s.startTime) {
      const [h, m] = s.startTime.split(':').map(Number)
      start.setUTCHours(h, m, 0, 0)
    } else {
      start.setUTCHours(9, 0, 0, 0)
    }
    const end = new Date(start.getTime() + 60 * 60 * 1000)
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${s.id}@roshdaneh`)
    lines.push(`DTSTAMP:${icsDate(new Date())}`)
    lines.push(`DTSTART:${icsDate(start)}`)
    lines.push(`DTEND:${icsDate(end)}`)
    lines.push(`SUMMARY:${s.title} — ${s.club.name}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')

  return new Response(lines.join('\r\n'), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'attachment; filename="attendance.ics"' },
  })
}