import { access, ChatError } from '@/lib/messaging/access'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { db, type Prisma } from '@/lib/db'
import { ensureAttendanceBot } from '@/lib/attendance-bot'
import { queuePushToUsers } from '@/lib/push'
import { guardianDeliveryGroups } from '@/lib/attendance-parents'
import { eligiblePushRecipients, governanceNoticeAuthorization } from './push-recipient'
import { guardianAccess } from './guardian'

type Notice = z.infer<typeof governanceNoticeAuthorization>

function noticeDetails(scope: Notice) {
  const attendance = '/dashboard/roshdaneh/attendance'
  const guardian = `${attendance}/children`
  switch (scope.kind) {
    case 'guardian-announcement':
      return { title: 'اطلاعیهٔ تازه', body: 'اطلاعیهٔ تازه‌ای در داشبورد سرپرست در دسترس است.', url: guardian }
    case 'guardian-attendance':
      return scope.capability === 'SUMMARY'
        ? { title: 'خلاصهٔ حضور', body: 'خلاصهٔ حضور در داشبورد سرپرست به‌روز شد.', url: guardian }
        : { title: 'به‌روزرسانی حضور', body: 'سوابق حضور در داشبورد سرپرست به‌روز شد.', url: guardian }
    case 'organization-attendance':
      return { title: 'بازبینی حضور و غیاب', body: 'موارد نیازمند بررسی در بخش حضور و غیاب در دسترس‌اند.', url: attendance }
    case 'club-attendance':
      return { title: scope.reason === 'REPEATED_ABSENCE' ? 'هشدار غیبت' : scope.reason === 'REMINDER' ? 'یادآوری حضور و غیاب' : 'حضور و غیاب باشگاه',
        body: 'بخش حضور و غیاب باشگاه را بررسی کنید.', url: attendance, clubId: scope.clubId }
  }
}

export async function publishGovernanceNotice(userIds: readonly string[], authorization: Notice, eventId: string) {
  const details = noticeDetails(authorization)
  const permitted = await eligiblePushRecipients(userIds, authorization, details.clubId)
  if (!permitted.length) return 0
  const actorId = await ensureAttendanceBot()
  const created = await db.notification.createManyAndReturn({
    data: permitted.map((userId) => ({
      id: createHash('sha256').update(JSON.stringify([authorization.kind, eventId, userId])).digest('hex'),
      userId, actorId, type: 'governance', authorization,
    })),
    select: { userId: true }, skipDuplicates: true,
  })
  if (created.length) await queuePushToUsers(created.map(({ userId }) => userId), { ...details, authorization })
  return created.length
}

export async function publishGuardianNotice(organizationId: string, childIds: string[], kind: 'absence' | 'announcement', eventId: string) {
  if (!childIds.length) return
  const notification = kind === 'announcement' ? 'ANNOUNCEMENTS' : 'ATTENDANCE'
  const { links } = await guardianAccess({ organizationId, childIds, notification })
  for (const [guardianId, linkIds] of guardianDeliveryGroups(links)) {
    await publishGovernanceNotice([guardianId], kind === 'announcement'
      ? { kind: 'guardian-announcement', linkIds }
      : { kind: 'guardian-attendance', linkIds, capability: 'ATTENDANCE' }, eventId)
  }
}

// Reuse decisions for repeated notices within the current request only.
function noticeReader(userId: string) {
  const rooms = new Map<string, Promise<number | null>>()
  const resolutions = new Map<string, Promise<boolean>>()
  return async (authorization: unknown) => {
    const chat = z.object({ kind: z.literal('chat'), conversationId: z.string(), sequence: z.number().int() }).safeParse(authorization)
    if (chat.success) {
      const { conversationId, sequence } = chat.data
      let decision = rooms.get(conversationId)
      if (!decision) {
        decision = access(db, conversationId, userId).then(({ seat }) => seat.visibleAfter).catch(e => {
          if (e instanceof ChatError) return null
          throw e
        })
        rooms.set(conversationId, decision)
      }
      const floor = await decision
      if (floor === null || sequence <= floor) return null
      return { title: 'پیام تازه', body: 'پیام تازه دارید.', url: '/dashboard/messages/chat/' + encodeURIComponent(conversationId), chat: true }
    }
    const parsed = governanceNoticeAuthorization.safeParse(authorization)
    if (!parsed.success) return null
    const details = noticeDetails(parsed.data)
    const key = parsed.data.kind === 'club-attendance'
      ? JSON.stringify([parsed.data.kind, parsed.data.clubId])
      : JSON.stringify(parsed.data)
    let decision = resolutions.get(key)
    if (!decision) {
      decision = eligiblePushRecipients([userId], parsed.data, details.clubId).then((ids) => ids.includes(userId))
      resolutions.set(key, decision)
    }
    return await decision ? details : null
  }
}

async function unreadGovernance(userId: string, read: ReturnType<typeof noticeReader>) {
  const authorized: string[] = []
  let after: string | undefined
  do {
    const rows: { id: string; authorization: Prisma.JsonValue }[] = await db.notification.findMany({
      where: { userId, type: 'governance', readAt: null, id: after ? { gt: after } : undefined },
      select: { id: true, authorization: true }, orderBy: { id: 'asc' }, take: 100,
    })
    for (const row of rows) if (await read(row.authorization)) authorized.push(row.id)
    after = rows.length === 100 ? rows.at(-1)?.id : undefined
  } while (after)
  return authorized
}

async function unreadCount(userId: string, read: ReturnType<typeof noticeReader>) {
  const [unread, governance] = await Promise.all([
    db.notification.count({ where: { userId, type: { not: 'governance' }, readAt: null } }),
    unreadGovernance(userId, read),
  ])
  return unread + governance.length
}

const rowSelect = {
  id: true, actorId: true, type: true, postId: true, clubId: true, snippet: true, readAt: true, createdAt: true, authorization: true,
} satisfies Prisma.NotificationSelect

export async function notificationInbox(userId: string, summary: boolean) {
  const read = noticeReader(userId)
  if (summary) return { unreadCount: await unreadCount(userId, read) }
  const notifications = []
  let cursor: string | undefined
  const unread = unreadCount(userId, read)
  do {
    const rows: Prisma.NotificationGetPayload<{ select: typeof rowSelect }>[] = await db.notification.findMany({
      where: { userId }, select: rowSelect, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...(cursor && { cursor: { id: cursor }, skip: 1 }), take: 50,
    })
    for (const { authorization, ...row } of rows) {
      const isRead = row.readAt !== null
      if (row.type === 'governance') {
        const details = await read(authorization)
        if (!details) continue
        notifications.push({ id: row.id, type: 'chat' in details ? 'message' : row.type, title: details.title, snippet: details.body, url: details.url, createdAt: row.createdAt, isRead })
      } else {
        notifications.push({ ...row, isRead })
      }
      if (notifications.length === 50) break
    }
    cursor = notifications.length < 50 && rows.length === 50 ? rows.at(-1)?.id : undefined
  } while (cursor)
  return { notifications, unreadCount: await unread }
}

export async function markNotificationsRead(userId: string, target: { all: true } | { id: string }) {
  const read = noticeReader(userId)
  const data = { readAt: new Date() }
  if ('all' in target) {
    const permitted = await unreadGovernance(userId, read)
    await db.notification.updateMany({
      where: { userId, readAt: null, OR: [{ type: { not: 'governance' } }, { type: 'governance', id: { in: permitted } }] }, data,
    })
  } else {
    const row = await db.notification.findFirst({ where: { userId, id: target.id, readAt: null }, select: { type: true, authorization: true } })
    if (row && (row.type !== 'governance' || await read(row.authorization))) {
      await db.notification.updateMany({ where: { userId, id: target.id, readAt: null }, data })
    }
  }
  return unreadCount(userId, read)
}
