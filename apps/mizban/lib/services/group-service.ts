import { db } from '@/lib/db'
import type { AddMemberValues, CreateGroupValues } from '@/lib/validations/reception'

export async function findGroupByNationalCode(tenantId: string, eventId: string, nationalCode: string) {
  const supervisor = await db.person.findFirst({
    where: { tenantId, eventId, nationalCode, isSupervisor: true },
    include: {
      group: {
        include: {
          supervisor: { include: { card: true } },
          members: { include: { card: true } },
          vehicles: { orderBy: { createdAt: 'asc' } },
        },
      },
    },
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
      include: {
        supervisor: { include: { card: true } },
        members: { include: { card: true } },
        vehicles: { orderBy: { createdAt: 'asc' } },
      },
    })

    return updated
  })
}

export async function getGroupOrThrow(tenantId: string, eventId: string, groupId: string) {
  const group = await db.group.findFirst({ where: { id: groupId, tenantId, eventId } })
  if (!group) throw new Error('گروه یافت نشد')
  return group
}

export async function getGroupDetail(tenantId: string, eventId: string, groupId: string) {
  return db.group.findFirst({
    where: { id: groupId, tenantId, eventId },
    include: {
      supervisor: { include: { card: true } },
      members: { include: { card: true }, orderBy: { createdAt: 'asc' } },
      vehicles: { orderBy: { createdAt: 'asc' } },
    },
  })
}

export async function findPersonByNationalCode(tenantId: string, eventId: string, nationalCode: string) {
  return db.person.findFirst({ where: { tenantId, eventId, nationalCode } })
}

/**
 * BR-03: زیر ۱۰ سال ثبت می‌شود ولی در مرحله‌ی صدور کارت نادیده گرفته می‌شود (این‌جا فقط ثبت است).
 */
export async function addMemberToGroup(
  tenantId: string,
  eventId: string,
  createdById: string,
  data: AddMemberValues
) {
  return db.person.create({
    data: {
      tenantId,
      eventId,
      groupId: data.groupId,
      firstName: data.firstName,
      lastName: data.lastName,
      nationalCode: data.nationalCode || null,
      gender: data.gender,
      ageGroup: data.ageGroup,
      relationToSupervisor: data.relationToSupervisor || null,
      mobile: data.mobile || null,
      isSupervisor: false,
      createdById,
    },
  })
}
