import { z } from 'zod'

export const depositItemSchema = z.object({
  title: z.string().trim().min(1, 'عنوان قلم الزامی است').max(100),
  quantity: z.number().int('تعداد باید عدد صحیح باشد').positive('تعداد باید مثبت باشد'),
  note: z.string().trim().max(200).optional().or(z.literal('')),
})

export type DepositItemValues = z.infer<typeof depositItemSchema>

export const createDepositSchema = z.object({
  personId: z.string().trim().min(1, 'انتخاب میهمان الزامی است'),
  note: z.string().trim().max(300).optional().or(z.literal('')),
  items: z.array(depositItemSchema).min(1, 'حداقل یک قلم امانت لازم است'),
})

export type CreateDepositValues = z.infer<typeof createDepositSchema>
