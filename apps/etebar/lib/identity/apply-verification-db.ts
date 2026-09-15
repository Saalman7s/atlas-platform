/**
 * نسخهٔ دیتابیسی `verifiedPersonnelData` برای مسیرهایی که رکورد `User` از قبل وجود دارد (پروفایل،
 * استعلام مجدد مدیر، تلاش دوبارهٔ خرید سهم، اعمال نام ثبت احوال): Personnel + `User.name` متصل +
 * ActivityLog تغییر نام، در یک تراکنش. ثبت‌نام‌ها `User` را همان‌جا می‌سازند و مستقیم از
 * `apply-verification.ts` استفاده می‌کنند.
 */
import type { Prisma } from '@prisma/etebar-client'
import { db } from '@/lib/db'
import {
  registryFullName,
  registryNameChangeDescription,
  verifiedPersonnelData,
  type VerifiedPersonnelInput,
} from './apply-verification'

export async function applyVerifiedIdentity(args: {
  personnel: { id: string; userId: string | null; firstName: string; lastName: string; fatherName: string | null }
  actor: { id: string; email: string }
  input: VerifiedPersonnelInput
  extraData?: Prisma.PersonnelUncheckedUpdateInput
}) {
  const { personnel, actor, input } = args
  const nameChange = registryNameChangeDescription(personnel, input.registry)
  const fullName = registryFullName(input.registry)

  return db.$transaction(async (tx) => {
    const updated = await tx.personnel.update({
      where: { id: personnel.id },
      data: { ...verifiedPersonnelData(input), ...args.extraData },
    })
    if (fullName && personnel.userId) {
      await tx.user.update({ where: { id: personnel.userId }, data: { name: fullName } })
    }
    if (nameChange) {
      await tx.activityLog.create({
        data: { userId: actor.id, userEmail: actor.email, action: 'UPDATE', entity: 'Personnel', entityId: personnel.id, description: nameChange },
      })
    }
    return updated
  })
}
