import { z } from 'zod'
import { db } from '@/lib/db'
import { readingCalendar } from '@/lib/reading-calendar'
import { activityJson, activityResponse } from '@/lib/activities/http'
import { identifier } from '@/lib/activities/contract'

const input = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('add'), title: z.string().trim().min(1).max(160), date: z.iso.date() }),
  z.strictObject({ action: z.literal('set'), id: identifier, done: z.boolean() }),
  z.strictObject({ action: z.literal('remove'), id: identifier }),
])

export function GET(request: Request) {
  return activityResponse(async userId => {
    const date = z.iso.date().nullable().parse(new URL(request.url).searchParams.get('date'))
    const day = date ? new Date(date) : readingCalendar().today
    const tasks = await db.plannerTask.findMany({ where: { userId, day }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { id: true, title: true, doneAt: true } })
    return activityJson({ date: day.toISOString().slice(0, 10), tasks })
  })
}

export function POST(request: Request) {
  return activityResponse(async userId => {
    const data = input.parse(await request.json().catch(() => null))
    if (data.action === 'add') {
      await db.plannerTask.create({ data: { userId, title: data.title, day: new Date(data.date) } })
      return activityJson({ ok: true }, 201)
    }
    const where = { id: data.id, userId }
    const result = data.action === 'remove' ? await db.plannerTask.deleteMany({ where })
      : await db.plannerTask.updateMany({ where, data: { doneAt: data.done ? new Date() : null } })
    return result.count ? activityJson({ ok: true }) : activityJson({ error: 'کار پیدا نشد.' }, 404)
  })
}
