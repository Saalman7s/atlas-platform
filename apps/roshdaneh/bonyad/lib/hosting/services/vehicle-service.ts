import { db } from '@/bonyad/lib/hosting/db'
import type { AddVehicleValues } from '@/bonyad/lib/hosting/validations/vehicle'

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

const VEHICLE_SORT_FIELDS = ['createdAt', 'type', 'note', 'group'] as const
type VehicleSortField = (typeof VEHICLE_SORT_FIELDS)[number]

export function isVehicleSortField(value: string): value is VehicleSortField {
  return (VEHICLE_SORT_FIELDS as readonly string[]).includes(value)
}

function buildVehicleOrderBy(sortBy: VehicleSortField, sortOrder: 'asc' | 'desc') {
  switch (sortBy) {
    case 'group':
      return { group: { code: sortOrder } }
    default:
      return { [sortBy]: sortOrder }
  }
}

/**
 * جست‌وجوی خودرو با (بخشی از) پلاک برای پیدا کردن خودرو و صاحبش (سرپرست گروه) — صفحه‌ی «وسایل نقلیه».
 */
export async function searchVehicles(
  tenantId: string,
  eventId: string,
  params: VehiclePlateFilter & {
    search?: string
    sortBy?: VehicleSortField
    sortOrder?: 'asc' | 'desc'
    page: number
    pageSize: number
  }
) {
  const { page, pageSize, search, sortBy = 'createdAt', sortOrder = 'desc', ...filter } = params
  const groupCodeFilter = search && /^\d+$/.test(search) ? Number(search) : undefined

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
    ...(search
      ? {
          OR: [
            { note: { contains: search, mode: 'insensitive' as const } },
            { group: { supervisor: { firstName: { contains: search, mode: 'insensitive' as const } } } },
            { group: { supervisor: { lastName: { contains: search, mode: 'insensitive' as const } } } },
            { group: { supervisor: { nationalCode: { contains: search } } } },
            { group: { supervisor: { mobile: { contains: search } } } },
            { carLeftDigits: { contains: search } },
            { carRightDigits: { contains: search } },
            { carRegionCode: { contains: search } },
            { motoTopDigits: { contains: search } },
            { motoBottomDigits: { contains: search } },
            ...(groupCodeFilter !== undefined ? [{ group: { code: groupCodeFilter } }] : []),
          ],
        }
      : {}),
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
      orderBy: buildVehicleOrderBy(sortBy, sortOrder),
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.vehicle.count({ where }),
  ])

  return { items, total }
}
