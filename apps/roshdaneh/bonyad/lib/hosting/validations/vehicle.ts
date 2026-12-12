import { z } from 'zod'
import { PLATE_LETTERS } from '@/bonyad/lib/hosting/constants/vehicle'

const carVehicleSchema = z.object({
  type: z.literal('CAR'),
  carLeftDigits: z.string().regex(/^\d{2}$/, 'باید ۲ رقم باشد'),
  carLetter: z.enum(PLATE_LETTERS as [string, ...string[]], { message: 'حرف پلاک نامعتبر است' }),
  carRightDigits: z.string().regex(/^\d{3}$/, 'باید ۳ رقم باشد'),
  carRegionCode: z.string().regex(/^\d{2}$/, 'باید ۲ رقم باشد'),
  note: z.string().trim().min(1, 'نام خودرو الزامی است').max(200),
})

const motorcycleVehicleSchema = z.object({
  type: z.literal('MOTORCYCLE'),
  motoTopDigits: z.string().regex(/^\d{3}$/, 'باید ۳ رقم باشد'),
  motoBottomDigits: z.string().regex(/^\d{5}$/, 'باید ۵ رقم باشد'),
  note: z.string().trim().min(1, 'مدل موتورسیکلت الزامی است').max(200),
})

export const addVehicleSchema = z.discriminatedUnion('type', [carVehicleSchema, motorcycleVehicleSchema])

export type AddVehicleValues = z.infer<typeof addVehicleSchema>
