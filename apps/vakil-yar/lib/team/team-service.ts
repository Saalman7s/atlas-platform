// سرپرست کارآموز جدید تعریف می‌کند — الگو از apps/mizban/lib/services/user-service.ts
// (ادمین کاربر جدید با رمز عبور مستقیم می‌سازد، بدون OTP/دعوت‌نامه).
import bcrypt from 'bcryptjs'
import { basePlanForRole } from '@atlas/entitlements'
import { RoleKey } from '@/lib/db'
import { db } from '@/lib/db'
import { planModel } from '@/lib/auth/capabilities'
import type { CurrentUser } from '@/lib/current-user'
import { can } from '@/lib/current-user'

export type CreateTraineeInput = {
  fullName: string
  mobile: string
  password: string
}

/** فقط سرپرست (trainee.manage) — کاربر جدید + عضویت TRAINEE + اشتراک BASIC در همان مؤسسه */
export async function createTrainee(user: CurrentUser, tenantId: string, input: CreateTraineeInput) {
  if (!(await can(user, 'trainee.manage'))) throw new Error('FORBIDDEN')

  const existing = await db.user.findUnique({ where: { mobile: input.mobile } })
  if (existing) throw new Error('MOBILE_TAKEN')

  const passwordHash = await bcrypt.hash(input.password, 10)
  const newUser = await db.user.create({
    data: { mobile: input.mobile, fullName: input.fullName, passwordHash },
  })
  const membership = await db.membership.create({
    data: { userId: newUser.id, tenantId, roleKey: RoleKey.TRAINEE },
  })
  await db.subscription.create({
    data: { userId: newUser.id, planKey: basePlanForRole(planModel, RoleKey.TRAINEE)! },
  })

  return { user: newUser, membership }
}

/** لیست کارآموزهای مؤسسه — برای دراپ‌داون تخصیص پرونده و صفحه‌ی مدیریت تیم */
export async function listTrainees(user: CurrentUser, tenantId: string) {
  if (!((await can(user, 'trainee.manage')) || (await can(user, 'case.assign')))) throw new Error('FORBIDDEN')

  return db.membership.findMany({
    where: { tenantId, roleKey: RoleKey.TRAINEE },
    include: { user: { select: { id: true, fullName: true, mobile: true } } },
    orderBy: { createdAt: 'desc' },
  })
}
