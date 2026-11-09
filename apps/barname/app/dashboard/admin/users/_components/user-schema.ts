// Source: rule 3 — zod schema colocated with form
import { z } from 'zod'

export const ROLE_LABELS: Record<string, string> = {
  SYSTEM_ADMIN: 'مدیر سامانه',
  HQ_EXPERT: 'کارشناس دفتر مرکزی',
  ISSUER: 'متصدی صدور',
  CITY_AGENT: 'نماینده شهر',
}

export const BRANCH_REQUIRED_ROLES = ['CITY_AGENT', 'ISSUER']

export const userCreateSchema = z.object({
  name: z.string().min(1, 'نام الزامی است'),
  phone: z.string().min(10, 'شماره موبایل معتبر نیست').max(11),
  password: z.string().min(6, 'رمز عبور حداقل ۶ کاراکتر'),
  role: z.enum(['SYSTEM_ADMIN', 'HQ_EXPERT', 'ISSUER', 'CITY_AGENT']),
  branchId: z.string().optional().nullable(),
})

export const userEditSchema = z.object({
  name: z.string().min(1, 'نام الزامی است'),
  role: z.enum(['SYSTEM_ADMIN', 'HQ_EXPERT', 'ISSUER', 'CITY_AGENT']),
  branchId: z.string().optional().nullable(),
  password: z.string().min(6).optional().or(z.literal('')),
  isLocked: z.boolean(),
})

export type UserCreateValues = z.infer<typeof userCreateSchema>
export type UserEditValues = z.infer<typeof userEditSchema>
