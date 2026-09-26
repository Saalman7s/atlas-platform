// Source: apps/bazaar/app/(protected)/accounting/books/lib/validation.ts (فاز ۲۴ کارت ۴، همان ساختار)
import { z } from 'zod'
import { jalaliToIso } from '@atlas/persian-date'

// JalaliDatePicker (@atlas/persian-date) روی کلاینت خودش خروجی را ISO می‌دهد (مهم #۳
// کارت ۶: «تاریخ جلالی از هسته می‌آید، بازنویسی نمی‌شود») — پس این regex فقط شکل
// خروجی همان کامپوننت را می‌پذیرد، نه یک پارسر جلالی تازه.
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/

const fiscalYearScalarFields = {
  title: z.string().trim().min(1, 'عنوان دوره الزامی است').max(60, 'عنوان دوره خیلی طولانی است'),
  startDate: z.string().trim().min(1, 'تاریخ شروع الزامی است').regex(isoDatePattern, 'تاریخ شروع نامعتبر است'),
  endDate: z.string().trim().min(1, 'تاریخ پایان الزامی است').regex(isoDatePattern, 'تاریخ پایان نامعتبر است'),
}

export const fiscalYearFormSchema = z
  .object(fiscalYearScalarFields)
  .refine((v) => new Date(v.startDate).getTime() < new Date(v.endDate).getTime(), {
    message: 'تاریخ پایان باید بعد از تاریخ شروع باشد',
    path: ['endDate'],
  })

export type FiscalYearFormValues = z.infer<typeof fiscalYearFormSchema>

export const defaultFiscalYearFormValues: FiscalYearFormValues = {
  title: '',
  startDate: '',
  endDate: '',
}

export function toFiscalYearPayload(values: FiscalYearFormValues) {
  return {
    title: values.title,
    startDate: values.startDate,
    endDate: values.endDate,
  }
}

export type FiscalYearFormPayload = ReturnType<typeof toFiscalYearPayload>

// قرارداد POST /api/fiscal-years — «مهم #۳» کارت ۶: jalaliToIso در مرز API. کلاینت
// همیشه ISO می‌فرستد (بالا)، ولی مرز API هرگز صرفاً به شکل ورودی کلاینت اعتماد نمی‌کند؛
// jalaliToIso این‌جا محافظ است، نه بازنویسیِ خودِ تبدیل جلالی→میلادی.
export const fiscalYearApiSchema = z
  .object({
    title: fiscalYearScalarFields.title,
    startDate: z
      .string()
      .trim()
      .min(1, 'تاریخ شروع الزامی است')
      .transform((v) => jalaliToIso(v))
      .refine((v) => !Number.isNaN(new Date(v).getTime()), { message: 'تاریخ شروع نامعتبر است' }),
    endDate: z
      .string()
      .trim()
      .min(1, 'تاریخ پایان الزامی است')
      .transform((v) => jalaliToIso(v))
      .refine((v) => !Number.isNaN(new Date(v).getTime()), { message: 'تاریخ پایان نامعتبر است' }),
  })
  .refine((v) => new Date(v.startDate).getTime() < new Date(v.endDate).getTime(), {
    message: 'تاریخ پایان باید بعد از تاریخ شروع باشد',
    path: ['endDate'],
  })

export type FiscalYearApiInput = z.infer<typeof fiscalYearApiSchema>
