// Source: rule 3 — zod schema colocated with form (AGENT_TEMPLATE rule 3)
import { z } from 'zod'

export const citySchema = z.object({
  name: z.string().min(1, 'نام شهر الزامی است').max(100, 'نام شهر حداکثر ۱۰۰ کاراکتر'),
})

export type CityFormValues = z.infer<typeof citySchema>
