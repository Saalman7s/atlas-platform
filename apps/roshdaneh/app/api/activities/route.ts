import { z } from 'zod'
import { activityInput } from '@/lib/activities/contract'
import { activityJson, activityResponse } from '@/lib/activities/http'
import { ownTimeline, readActivityCursor, recordActivity } from '@/lib/activities/service'

const period = z.iso.date().transform((value) => new Date(`${value}T00:00:00+03:30`)).optional()
const query = z.object({ category: z.string().regex(/^[a-z][a-z0-9_]{0,59}$/).optional(), from: period, until: period })
  .refine(({ from, until }) => !from || !until || from < until)

export function GET(request: Request) {
  return activityResponse(async (userId) => {
    const params = new URL(request.url).searchParams
    const filter = query.parse(Object.fromEntries(params))
    return activityJson(await ownTimeline(userId, readActivityCursor(params.get('cursor')), filter.category, filter.from, filter.until))
  })
}

export function POST(request: Request) {
  return activityResponse(async (userId) => {
    const { activity, created } = await recordActivity(userId, activityInput.parse(await request.json().catch(() => null)))
    return activityJson({ activity }, created ? 201 : 200)
  })
}
