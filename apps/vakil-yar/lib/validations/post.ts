// اسکیمای فرم مقاله — رجوع به
// docs/vakil-yar/features/resume-templates-and-content.md بخش ب.
import { z } from 'zod'

export const lawyerPostSchema = z.object({
  title: z.string().min(3, 'عنوان باید حداقل ۳ کاراکتر باشد').max(200, 'حداکثر ۲۰۰ کاراکتر'),
  excerpt: z.string().max(300, 'حداکثر ۳۰۰ کاراکتر').optional().nullable(),
  // ورودی خام TipTap — پاک‌سازی allow-list در سرور (lib/content/sanitize.ts) پیش از
  // ذخیره انجام می‌شود؛ این اسکیما فقط طول/الزامی‌بودن را چک می‌کند، نه امنیت را.
  contentHtml: z.string().min(1, 'محتوای مقاله نمی‌تواند خالی باشد'),
  coverUrl: z.string().url('آدرس نامعتبر است').optional().nullable().or(z.literal('')),
  metaTitle: z.string().max(70, 'حداکثر ۷۰ کاراکتر').optional().nullable(),
  metaDescription: z.string().max(160, 'حداکثر ۱۶۰ کاراکتر').optional().nullable(),
})

export type LawyerPostInput = z.infer<typeof lawyerPostSchema>

export const rejectPostSchema = z.object({
  reason: z.string().min(5, 'دلیل رد باید حداقل ۵ کاراکتر باشد'),
})
