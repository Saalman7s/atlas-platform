// اسکیمای فرم‌های چک‌لیست (S1-L) — مستقل از lib/validations/case.ts چون آن فایل مال
// نشست A است (رجوع به جدول مالکیت sprint1-remaining.md بند ۱)
import { z } from 'zod'

export const createAssignedChecklistSchema = z.object({
  title: z.string().min(2, 'عنوان اقدام الزامی است'),
  // ISO date/datetime از JalaliDatePicker — طبق spec «مهلت» جزو سه فیلد اجباری اقدام است
  dueDate: z.string().min(1, 'مهلت الزامی است'),
  caseId: z.string().optional(),
  traineeMembershipId: z.string().min(1, 'انتخاب کارآموز الزامی است'),
})

export const createPersonalChecklistSchema = z.object({
  title: z.string().min(2, 'عنوان اقدام الزامی است'),
  dueDate: z.string().optional(),
  caseId: z.string().optional(),
})

export const toggleChecklistSchema = z.object({
  done: z.boolean(),
})
