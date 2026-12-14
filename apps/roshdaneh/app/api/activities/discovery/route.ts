import { z } from 'zod'
import { db } from '@/lib/db'
import { activityJson, activityResponse } from '@/lib/activities/http'

export function GET() {
  return activityResponse(async (userId) => {
    const record = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { activityDiscoveryEnabled: true } })
    return activityJson({ enabled: record.activityDiscoveryEnabled })
  })
}

export function PATCH(request: Request) {
  return activityResponse(async (userId) => {
    const { enabled } = z.strictObject({ enabled: z.boolean() }).parse(await request.json().catch(() => null))
    const { count } = await db.user.updateMany({
      where: { id: userId, isActive: true, accountStatus: 'active' }, data: { activityDiscoveryEnabled: enabled },
    })
    return count ? activityJson({ enabled }) : activityJson({ error: 'حساب در دسترس نیست.' }, 403)
  })
}
