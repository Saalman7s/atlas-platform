import { db } from '@/lib/db'
import type { AddVehicleValues } from '@/lib/validations/vehicle'

/** یک گروه می‌تواند چند خودرو داشته باشد (BR توسط کاربر تأیید شد). */
export async function addVehicleToGroup(
  tenantId: string,
  eventId: string,
  groupId: string,
  createdById: string,
  data: AddVehicleValues
) {
  const group = await db.group.findFirst({ where: { id: groupId, tenantId, eventId } })
  if (!group) throw new Error('NOT_FOUND: گروه یافت نشد')

  if (data.type === 'CAR') {
    return db.vehicle.create({
      data: {
        tenantId,
        eventId,
        groupId,
        type: 'CAR',
        carLeftDigits: data.carLeftDigits,
        carLetter: data.carLetter,
        carRightDigits: data.carRightDigits,
        carRegionCode: data.carRegionCode,
        note: data.note || null,
        createdById,
      },
    })
  }

  return db.vehicle.create({
    data: {
      tenantId,
      eventId,
      groupId,
      type: 'MOTORCYCLE',
      motoTopDigits: data.motoTopDigits,
      motoBottomDigits: data.motoBottomDigits,
      note: data.note || null,
      createdById,
    },
  })
}

export async function removeVehicle(tenantId: string, eventId: string, vehicleId: string) {
  const vehicle = await db.vehicle.findFirst({ where: { id: vehicleId, tenantId, eventId } })
  if (!vehicle) throw new Error('NOT_FOUND: خودرو یافت نشد')
  await db.vehicle.delete({ where: { id: vehicleId } })
}

export interface VehiclePlateFilter {
  type?: 'CAR' | 'MOTORCYCLE'
  carLeftDigits?: string
  carLetter?: string
  carRightDigits?: string
  carRegionCode?: string
  motoTopDigits?: string
  motoBottomDigits?: string
}

/**
 * جست‌وجوی خودرو با (بخشی از) پلاک برای پیدا کردن خودرو و صاحبش (سرپرست گروه) — صفحه‌ی «وسایل نقلیه».
 */
export async function searchVehicles(
  tenantId: string,
  eventId: string,
  params: VehiclePlateFilter & { page: number; pageSize: number }
) {
  const { page, pageSize, ...filter } = params

  const where = {
    tenantId,
    eventId,
    ...(filter.type ? { type: filter.type } : {}),
    ...(filter.carLeftDigits ? { carLeftDigits: { contains: filter.carLeftDigits } } : {}),
    ...(filter.carLetter ? { carLetter: filter.carLetter } : {}),
    ...(filter.carRightDigits ? { carRightDigits: { contains: filter.carRightDigits } } : {}),
    ...(filter.carRegionCode ? { carRegionCode: { contains: filter.carRegionCode } } : {}),
    ...(filter.motoTopDigits ? { motoTopDigits: { contains: filter.motoTopDigits } } : {}),
    ...(filter.motoBottomDigits ? { motoBottomDigits: { contains: filter.motoBottomDigits } } : {}),
  }

  const [items, total] = await Promise.all([
    db.vehicle.findMany({
      where,
      include: {
        group: {
          select: {
            id: true,
            code: true,
            supervisor: { select: { firstName: true, lastName: true, nationalCode: true, mobile: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.vehicle.count({ where }),
  ])

  return { items, total }
}
