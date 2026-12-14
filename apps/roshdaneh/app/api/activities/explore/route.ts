import { z } from 'zod'
import { activityJson, activityResponse } from '@/lib/activities/http'
import { exploreActivities } from '@/lib/activities/explore'

const query = z.object({
  search: z.string().trim().max(80).optional(),
  category: z.string().regex(/^[a-z][a-z0-9_]{0,59}$/).optional(),
  following: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
})

export function GET(request: Request) {
  return activityResponse(async (userId) => activityJson(await exploreActivities(userId, query.parse(Object.fromEntries(new URL(request.url).searchParams)))))
}
