import { db } from '@/lib/db'

export async function growthSummary(userId: string) {
  const [awards, xp, completedTasks, activityCount] = await Promise.all([
    db.growthAward.findMany({ where: { userId }, orderBy: [{ issuedAt: 'desc' }, { id: 'asc' }],
      select: { id: true, title: true, kind: true, issuedAt: true } }),
    db.xpEvent.aggregate({ where: { userId }, _sum: { points: true } }),
    db.plannerTask.count({ where: { userId, doneAt: { not: null } } }),
    db.personalActivity.count({ where: { userId } }),
  ])
  return { awards, points: xp._sum.points ?? 0, completedTasks, activityCount }
}
