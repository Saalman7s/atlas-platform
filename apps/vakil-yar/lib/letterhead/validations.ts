// اسکیمای PUT /api/letterhead. مقدار url خروجی /api/upload یک مسیر نسبی است
// (مثلاً /api/files/letterheads/xxx.jpg، نه URL مطلق) — پس z.string() ساده، نه z.url().
import { z } from 'zod'

export const updateLetterheadSchema = z
  .object({
    fileUrl: z.string().min(1).optional(),
    stampUrl: z.string().min(1).optional(),
  })
  .refine((v) => v.fileUrl !== undefined || v.stampUrl !== undefined, {
    message: 'داده‌ای برای ذخیره ارسال نشده',
  })

export type UpdateLetterheadInput = z.infer<typeof updateLetterheadSchema>
