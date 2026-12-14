import { identifier } from '@/lib/activities/contract'
import { activityJson, activityResponse } from '@/lib/activities/http'
import { publicTimeline } from '@/lib/activities/service'

export function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return activityResponse(async (userId) => activityJson(await publicTimeline(userId, identifier.parse((await params).id))))
}
