// Source: apps/bazaar/app/(protected)/categories/lib/validation.ts (همان ساختار: فرم + قرارداد API جدا)
import { z } from 'zod'

// docs/bazaar/features/price-campaigns.md — قاعده: raw=price×(100-percent)/100،
// rounded=roundStep>0 ? round(raw/roundStep)×roundStep : raw، final=max(0, rounded-charmDelta)
const campaignScalarFields = {
  title: z.string().trim().min(1, 'عنوان کمپین الزامی است').max(200, 'عنوان خیلی طولانی است'),
  percent: z
    .number()
    .int('درصد باید عدد صحیح باشد')
    .min(0, 'درصد باید بین ۰ و ۱۰۰ باشد')
    .max(100, 'درصد باید بین ۰ و ۱۰۰ باشد'),
  // صفر یعنی گرد نکن (تست پذیرش ۹: roundStep=0 و charmDelta=0 ⟹ درصد سادهٔ بدون گرد کردن)
  roundStep: z.number().int('پلهٔ گرد کردن باید عدد صحیح باشد').min(0, 'پلهٔ گرد کردن نمی‌تواند منفی باشد'),
  charmDelta: z.number().int('تعدیل جذاب باید عدد صحیح باشد').min(0, 'تعدیل جذاب نمی‌تواند منفی باشد'),
  // رشتهٔ YYYY-MM-DD از JalaliDatePicker — تبدیل به Date سمت API انجام می‌شود
  startsAt: z.string().trim().min(1, 'تاریخ شروع الزامی است'),
  endsAt: z.string().trim().min(1).nullable().optional(),
  isActive: z.boolean(),
  // خالی یعنی همهٔ دسته‌ها
  categoryIds: z.array(z.string().trim().min(1)),
}

export const campaignFormSchema = z.object(campaignScalarFields)
export type CampaignFormValues = z.infer<typeof campaignFormSchema>

export const defaultCampaignFormValues: CampaignFormValues = {
  title: '',
  percent: 20,
  roundStep: 5000,
  charmDelta: 1000,
  startsAt: '',
  endsAt: null,
  isActive: true,
  categoryIds: [],
}

export const campaignApiSchema = z.object(campaignScalarFields)
export type CampaignApiInput = z.infer<typeof campaignApiSchema>
