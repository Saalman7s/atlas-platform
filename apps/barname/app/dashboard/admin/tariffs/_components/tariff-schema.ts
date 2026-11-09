// Source: rule 3 — zod schema colocated with form
import { z } from 'zod'

export const tariffSchema = z.object({
  originCityId: z.string().min(1, 'شهر مبدأ الزامی است'),
  destCityId: z.string().min(1, 'شهر مقصد الزامی است'),
  perUnitAmount: z.coerce.number().int().positive('مبلغ باید مثبت باشد'),
})

export const tariffEditSchema = tariffSchema.pick({ perUnitAmount: true })

export type TariffFormValues = z.infer<typeof tariffSchema>
export type TariffEditValues = z.infer<typeof tariffEditSchema>
