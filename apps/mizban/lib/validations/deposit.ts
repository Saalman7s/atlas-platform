import { z } from 'zod'

export const depositItemSchema = z.object({
  title: z.string().trim().min(1, 'عنوان قلم الزامی است').max(100),
  quantity: z.number().int('تعداد باید عدد صحیح باشد').positive('تعداد باید مثبت باشد'),
  note: z.string().trim().max(200).optional().or(z.literal('')),
})

export type DepositItemValues = z.infer<typeof depositItemSchema>

export const createDepositSchema = z.object({
  depositorName: z.string().trim().min(2, 'نام سپارنده باید حداقل ۲ کاراکتر باشد').max(100),
  depositorNc: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .refine((v) => !v || /^\d{10}$/.test(v), 'کد ملی باید ۱۰ رقم عددی باشد'),
  cardNumber: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .refine((v) => !v || /^\d+$/.test(v), 'شماره کارت باید عدد باشد'),
  phone: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .refine((v) => !v || /^09\d{9}$/.test(v), 'شماره موبایل نامعتبر است (09xxxxxxxxx)'),
  note: z.string().trim().max(300).optional().or(z.literal('')),
  items: z.array(depositItemSchema).min(1, 'حداقل یک قلم امانت لازم است'),
})

export type CreateDepositValues = z.infer<typeof createDepositSchema>

export const searchDepositSchema = z.object({
  query: z.string().trim().min(1, 'مقدار جستجو الزامی است'),
})

export type SearchDepositValues = z.infer<typeof searchDepositSchema>
