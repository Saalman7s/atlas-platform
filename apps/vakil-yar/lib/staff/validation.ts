// اسکیمای فرم‌های صفحه‌ی کارکنان دفتر (S1-O) — جدا از lib/validations/case.ts چون آن فایل
// مالکیت نشست A است (رجوع به docs/vakil-yar/features/sprint1-remaining.md بند ۱).
import { z } from 'zod'

export const createStaffSchema = z.object({
  fullName: z.string().min(2, 'نام باید حداقل ۲ کاراکتر باشد'),
  mobile: z.string().regex(/^09\d{9}$/, 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود'),
  password: z.string().min(6, 'رمز عبور باید حداقل ۶ کاراکتر باشد'),
  // فهرست کلیدهای قابلیت — معتبربودن هر کلید در staff-service.ts در برابر
  // planModel.capabilities دوباره چک می‌شود (نباید فقط به ورودی کلاینت اعتماد کرد)
  capabilities: z.array(z.string()).default([]),
})

export const updateStaffGrantsSchema = z.object({
  capabilities: z.array(z.string()).default([]),
})
