import { getClubScope, canManageClub } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const recordSchema = z.object({
  membershipId: z.string().min(1).max(100),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
  lateMinutes: z.number().int().min(1).max(480).nullable().optional(),
  note: z.string().trim().max(300).optional(),
}).refine((value) => value.status === 'LATE' ? Boolean(value.lateMinutes) : value.lateMinutes == null, {
  message: 'برای تأخیر، دقیقه را ثبت کنید؛ برای وضعیت‌های دیگر مقدار تأخیر لازم نیست.',
})

const sessionSchema = z.object({
  clubId: z.string().min(1).max(100),
  title: z.string().trim().min(2).max(160),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  records: z.array(recordSchema).min(1).max(500),
}).refine((value) => new Set(value.records.map((record) => record.membershipId)).size === value.records.length, {
  message: 'هر عضو فقط یک‌بار می‌تواند در این جلسه ثبت شود.',
})

export async function GET() {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const clubs = await db.growthClub.findMany({
    where: {
      organizationId: scope.organizationId,
      ...(scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN' ? {} : {
        members: { some: { userId: scope.userId, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] } } },
      }),
    },
    orderBy: { name: 'asc' },
    select: {
      id: true, name: true,
      members: {
        where: { status: 'ACTIVE' }, orderBy: { joinedAt: 'asc' },
        select: { id: true, role: true, user: { select: { id: true, name: true } } },
      },
    },
  })
  const sessions = await db.growthClubAttendanceSession.findMany({
    where: { organizationId: scope.organizationId, clubId: { in: clubs.map((club) => club.id) } },
    orderBy: [{ sessionDate: 'desc' }, { createdAt: 'desc' }], take: 100,
    select: {
      id: true, clubId: true, title: true, sessionDate: true, createdAt: true,
      club: { select: { name: true } },
      createdBy: { select: { id: true, name: true } },
      records: { select: { id: true, membershipId: true, status: true, lateMinutes: true, note: true, membership: { select: { user: { select: { name: true } } } } } },
    },
  })
  return NextResponse.json({ clubs, sessions })
}

export async function POST(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const parsed = sessionSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات حضور و غیاب معتبر نیست.' }, { status: 422 })
  const value = parsed.data
  const date = new Date(`${value.sessionDate}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value.sessionDate) {
    return NextResponse.json({ error: 'تاریخ جلسه معتبر نیست.' }, { status: 422 })
  }

  const club = await db.growthClub.findFirst({ where: { id: value.clubId, organizationId: scope.organizationId }, select: { id: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
  if (!await canManageClub(scope.userId, scope.organizationId, club.id, scope.role)) {
    return NextResponse.json({ error: 'فقط مدیر یا مالک باشگاه می‌تواند حضور و غیاب ثبت کند.' }, { status: 403 })
  }

  const roster = await db.growthClubMember.findMany({ where: { clubId: club.id, status: 'ACTIVE' }, select: { id: true, userId: true, user: { select: { id: true, name: true } } } })
  const allowed = new Set(roster.map((member) => member.id))
  if (roster.length !== value.records.length || value.records.some((record) => !allowed.has(record.membershipId))) {
    return NextResponse.json({ error: 'فهرست اعضا تغییر کرده است؛ فهرست را تازه‌سازی کنید و همهٔ اعضای فعال را ثبت کنید.' }, { status: 409 })
  }

  try {
    const session = await db.growthClubAttendanceSession.create({
      data: {
        organizationId: scope.organizationId,
        clubId: club.id,
        createdById: scope.userId,
        title: value.title,
        sessionDate: date,
        records: { create: value.records.map((record) => ({ membershipId: record.membershipId, status: record.status, lateMinutes: record.status === 'LATE' ? record.lateMinutes : null, note: record.note || null })) },
      },
      select: { id: true, title: true, sessionDate: true },
    })

    // Check for consecutive absences (3+) and alert recipients (best-effort).
    try {
      const recentSessions = await db.growthClubAttendanceSession.findMany({
        where: { clubId: club.id },
        orderBy: { sessionDate: 'desc' },
        take: 5,
        select: { records: { select: { membershipId: true, status: true } } },
      })
      const absentMembers = new Set(value.records.filter((r) => r.status === 'ABSENT').map((r) => r.membershipId))
      const alertMembers: string[] = []
      for (const membershipId of absentMembers) {
        let streak = 0
        for (const s of recentSessions) {
          const rec = s.records.find((r) => r.membershipId === membershipId)
          if (rec?.status === 'ABSENT') streak += 1
          else break
        }
        if (streak >= 3) alertMembers.push(membershipId)
      }
      if (alertMembers.length > 0) {
        const creator = await db.user.findUnique({ where: { id: scope.userId }, select: { email: true, phone: true } })
        if (creator) {
          const { findRoshdanehUser } = await import('@/lib/attendance-bot')
          const roshdanehUser = await findRoshdanehUser(scope.userId, creator)
          if (roshdanehUser) {
            const roshdanehDb = (await import('@/lib/db')).db
            const { attendanceRecipientsOf, ensureAttendanceBot } = await import('@/lib/attendance-bot')
            const recipients = attendanceRecipientsOf(roshdanehUser.profileData)
            if (recipients.length > 0) {
              const botId = await ensureAttendanceBot()
              const alertBody = `هشدار: ${alertMembers.length} متربی ۳ جلسهٔ متوالی غایب بوده‌اند (${value.title}، ${value.sessionDate}).`
              for (const recipientId of recipients) {
                let conv = await roshdanehDb.conversation.findFirst({ where: { OR: [{ userAId: botId, userBId: recipientId }, { userAId: recipientId, userBId: botId }] } })
                if (!conv) conv = await roshdanehDb.conversation.create({ data: { userAId: botId, userBId: recipientId } })
                await roshdanehDb.message.create({ data: { conversationId: conv.id, senderId: botId, body: alertBody } })
                await roshdanehDb.conversation.update({ where: { id: conv.id }, data: { lastMessageAt: new Date() } })
              }
              try {
                const { queuePushToUsers } = await import('@/lib/push')
                await queuePushToUsers(recipients, { title: 'هشدار غیبت', body: alertBody, url: '/dashboard/notifications' })
              } catch {}
            }
          }
        }
      }
    } catch (alertError) {
      console.error('[attendance] consecutive-absence alert failed', alertError instanceof Error ? alertError.message : alertError)
    }

    // Notify the recipients defined by the recording coach (best-effort).
    try {
      const creator = await db.user.findUnique({ where: { id: scope.userId }, select: { email: true, phone: true, name: true } })
      if (creator) {
        const { findRoshdanehUser } = await import('@/lib/attendance-bot')
        const roshdanehUser = await findRoshdanehUser(scope.userId, creator)
        if (roshdanehUser) {
          const roshdanehDb = (await import('@/lib/db')).db
          const { ensureAttendanceBot, attendanceRecipientsOf } = await import('@/lib/attendance-bot')
          const recipients = attendanceRecipientsOf(roshdanehUser.profileData)
          if (recipients.length > 0) {
            const botId = await ensureAttendanceBot()
            const present = value.records.filter((r) => r.status === 'PRESENT').length
            const absent = value.records.filter((r) => r.status === 'ABSENT').length
            const late = value.records.filter((r) => r.status === 'LATE').length
            const excused = value.records.filter((r) => r.status === 'EXCUSED').length
            const body = `حضور و غیاب «${value.title}» (${value.sessionDate}): حاضر ${present}، غایب ${absent}، تأخیر ${late}، موجه ${excused}.`
            for (const recipientId of recipients) {
              let conv = await roshdanehDb.conversation.findFirst({ where: { OR: [{ userAId: botId, userBId: recipientId }, { userAId: recipientId, userBId: botId }] } })
              if (!conv) conv = await roshdanehDb.conversation.create({ data: { userAId: botId, userBId: recipientId } })
              await roshdanehDb.message.create({ data: { conversationId: conv.id, senderId: botId, body } })
              await roshdanehDb.conversation.update({ where: { id: conv.id }, data: { lastMessageAt: new Date() } })
            }

            // Send a push notification to the same recipients (best-effort).
            try {
              const { queuePushToUsers } = await import('@/lib/push')
              await queuePushToUsers(recipients, {
                title: 'حضور و غیاب',
                body: absent > 0 ? `غایب: ${absent} نفر — ${value.title} (${value.sessionDate})` : `جلسهٔ «${value.title}» ثبت شد (${value.sessionDate}).`,
                url: '/dashboard/notifications',
              })
            } catch (pushError) {
              console.error('[attendance] push failed', pushError instanceof Error ? pushError.message : pushError)
            }
          }
        }
      }
    } catch (notifyError) {
      console.error('[attendance] notify failed', notifyError instanceof Error ? notifyError.message : notifyError)
    }

    // Notify parents of absent members (best-effort).
    try {
      const absentMembershipIds = new Set(value.records.filter((r) => r.status === 'ABSENT').map((r) => r.membershipId))
      const absentUserIds = roster.filter((m) => absentMembershipIds.has(m.id)).map((m) => m.user.id)
      if (absentUserIds.length > 0) {
        const { parentsOfAbsentMembers } = await import('@/lib/attendance-parents')
        const parentIds = await parentsOfAbsentMembers(absentUserIds)
        if (parentIds.length > 0) {
          try {
            const { queuePushToUsers } = await import('@/lib/push')
            await queuePushToUsers(parentIds, {
              title: 'غیبت فرزند',
              body: `${absentUserIds.length} فرزند شما در جلسهٔ «${value.title}» (${value.sessionDate}) غایب بودند.`,
              url: '/dashboard/roshdaneh/attendance/children',
            })
          } catch (pushError) {
            console.error('[attendance] parent push failed', pushError instanceof Error ? pushError.message : pushError)
          }
        }
      }
    } catch (parentError) {
      console.error('[attendance] parent notify failed', parentError instanceof Error ? parentError.message : parentError)
    }

    return NextResponse.json({ session }, { status: 201 })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'جلسه‌ای با همین عنوان و تاریخ برای این باشگاه ثبت شده است.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'ثبت حضور و غیاب انجام نشد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
}
