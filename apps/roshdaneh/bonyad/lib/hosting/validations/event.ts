import { z } from 'zod'
import { mealSlotSchema } from '@/bonyad/lib/hosting/validations/reception'

const isoDate = z.string().refine((v) => !isNaN(Date.parse(v)), 'تاریخ نامعتبر است')
const hhmm = z.string().regex(/^\d{2}:\d{2}$/, 'قالب زمان باید HH:mm باشد')

export const createEventSchema = z
  .object({
    name: z.string().trim().min(2, 'نام دوره باید حداقل ۲ کاراکتر باشد').max(150),
    startDate: isoDate,
    startSlot: mealSlotSchema,
    endDate: isoDate,
    endSlot: mealSlotSchema,
    cardStart: z.number().int().min(1, 'شماره شروع کارت باید حداقل ۱ باشد'),
    cardCount: z.number().int().min(1, 'تعداد کارت باید حداقل ۱ باشد'),
    khademCardStart: z.number().int().min(1, 'شماره شروع کارت خادم باید حداقل ۱ باشد').optional(),
    khademCardCount: z.number().int().min(1, 'تعداد کارت خادم باید حداقل ۱ باشد').optional(),
    breakfastStart: hhmm,
    breakfastEnd: hhmm,
    lunchStart: hhmm,
    lunchEnd: hhmm,
    dinnerStart: hhmm,
    dinnerEnd: hhmm,
  })
  .refine((v) => new Date(v.endDate) >= new Date(v.startDate), {
    message: 'تاریخ پایان باید بعد از تاریخ شروع باشد',
    path: ['endDate'],
  })

export type CreateEventValues = z.infer<typeof createEventSchema>

export const updateEventSchema = createEventSchema

export type UpdateEventValues = z.infer<typeof updateEventSchema>
