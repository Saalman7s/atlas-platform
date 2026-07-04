import { z } from 'zod'
import { PLATE_LETTERS } from '@/lib/constants/vehicle'

const carVehicleSchema = z.object({
  type: z.literal('CAR'),
  carLeftDigits: z.string().regex(/^\d{2}$/, 'باید ۲ رقم باشد'),
  carLetter: z.enum(PLATE_LETTERS as [string, ...string[]], { message: 'حرف پلاک نامعتبر است' }),
  carRightDigits: z.string().regex(/^\d{3}$/, 'باید ۳ رقم باشد'),
  carRegionCode: z.string().regex(/^\d{2}$/, 'باید ۲ رقم باشد'),
  note: z.string().trim().max(200).optional().or(z.literal('')),
})

const motorcycleVehicleSchema = z.object({
  type: z.literal('MOTORCYCLE'),
  motoTopDigits: z.string().regex(/^\d{3}$/, 'باید ۳ رقم باشد'),
  motoBottomDigits: z.string().regex(/^\d{5}$/, 'باید ۵ رقم باشد'),
  note: z.string().trim().max(200).optional().or(z.literal('')),
})

export const addVehicleSchema = z.discriminatedUnion('type', [carVehicleSchema, motorcycleVehicleSchema])

export type AddVehicleValues = z.infer<typeof addVehicleSchema>
