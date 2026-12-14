import { catalogAction } from '@/lib/activities/contract'
import { activityJson, activityResponse } from '@/lib/activities/http'
import { activityCatalog, changeActivityCatalog } from '@/lib/activities/service'

export function GET() {
  return activityResponse(async () => activityJson(await activityCatalog()))
}

export function POST(request: Request) {
  return activityResponse(async (userId) => activityJson(await changeActivityCatalog(userId, catalogAction.parse(await request.json().catch(() => null))), 201))
}
