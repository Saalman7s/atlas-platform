import { db } from '@/lib/db'
import type { CreateGroupValues } from '@/lib/validations/reception'

export async function findGroupByNationalCode(tenantId: string, eventId: string, nationalCode: string) {
  const supervisor = await db.person.findFirst({
    where: { tenantId, eventId, nationalCode, isSupervisor: true },
    include: { group: { include: { supervisor: true, members: true } } },
  })
  return supervisor?.group ?? null
}

/**
 * BR-01/BR-02: کد ملی سرپرست الزامی و در هر دوره یکتاست؛ اسکن تکراری باید قبل از این تابع
 * با findGroupByNationalCode بررسی شده باشد. گروه و سرپرست در یک تراکنش ساخته می‌شوند
 * چون Group.supervisorId فقط بعد از ساخت Person قابل تنظیم است.
 */
export async function createGroupWithSupervisor(
  tenantId: string,
  eventId: string,
  createdById: string,
  data: CreateGroupValues
) {
  return db.$transaction(async (tx) => {
    const last = await tx.group.findFirst({
      where: { tenantId, eventId },
      orderBy: { code: 'desc' },
      select: { code: true },
    })
    const code = (last?.code ?? 0) + 1

    const group = await tx.group.create({
      data: { tenantId, eventId, code, createdById },
    })

    const supervisor = await tx.person.create({
      data: {
        tenantId,
        eventId,
        groupId: group.id,
        firstName: data.firstName,
        lastName: data.lastName,
        nationalCode: data.nationalCode,
        gender: data.gender,
        ageGroup: data.ageGroup,
        mobile: data.mobile,
        province: data.province || null,
        city: data.city || null,
        address: data.address || null,
        idDocType: data.idDocType,
        isSupervisor: true,
        createdById,
      },
    })

    const updated = await tx.group.update({
      where: { id: group.id },
      data: { supervisorId: supervisor.id },
      include: { supervisor: true, members: true },
    })

    return updated
  })
}
