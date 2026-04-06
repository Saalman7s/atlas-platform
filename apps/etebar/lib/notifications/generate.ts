import { db } from '@/lib/db'

export async function generateNotifications(userId: string) {
  const userExists = await db.user.findUnique({ where: { id: userId }, select: { id: true } })
  if (!userExists) return

  const existing = await db.notification.count({
    where: { userId, createdAt: { gte: new Date(Date.now() - 6 * 60 * 60 * 1000) } },
  })

  if (existing > 0) return

  await db.notification.create({
    data: {
      userId,
      type: 'SYSTEM',
      title: 'وضعیت سامانه',
      message: 'اعلان‌های سامانه برای نسخه MVP فعال است.',
      priority: 'LOW',
    },
  })
}
