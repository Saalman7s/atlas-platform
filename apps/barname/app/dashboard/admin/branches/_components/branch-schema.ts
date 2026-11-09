// Source: rule 3 — zod schema colocated with form
import { z } from 'zod'

export const branchSchema = z.object({
  name: z.string().min(1, 'نام شعبه الزامی است').max(100),
  cityId: z.string().min(1, 'انتخاب شهر الزامی است'),
  numberPrefix: z.string().min(1, 'پیشوند شماره الزامی است').max(10, 'پیشوند حداکثر ۱۰ کاراکتر'),
})

export type BranchFormValues = z.infer<typeof branchSchema>
