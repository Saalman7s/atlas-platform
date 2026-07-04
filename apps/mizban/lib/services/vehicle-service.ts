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
