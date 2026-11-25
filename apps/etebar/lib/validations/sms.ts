import { z } from 'zod'

export const smsProviderSchema = z.enum(['sms-ir', 'melipayamak'])

/**
 * بدنهٔ `PUT /api/sms/settings` (کارت ۰۵). برخلاف `apps/mizban/lib/validations/sms.ts`:
 * `publicBaseUrl` ندارد (اعتبار شرکت واحد است، نه تنانتی که لینک کوتاه بسازد).
 * `apiKey` خالی/غایب یعنی «کلید قبلی را دست نزن» — `updateSmsSettings` همین قرارداد را پیاده
 * می‌کند؛ اینجا فقط هر دو حالت را مجاز می‌کند.
 */
export const updateSmsSettingsSchema = z.object({
  provider: smsProviderSchema.default('sms-ir'),
  apiKey: z.string().trim().optional().or(z.literal('')),
  lineNumber: z.string().trim().optional().or(z.literal('')),
  templates: z.record(z.string(), z.number().int().positive()).default({}),
  devMode: z.boolean().optional(),
})

export type UpdateSmsSettingsValues = z.infer<typeof updateSmsSettingsSchema>

export const testSmsSchema = z.object({
  purpose: z.string().min(1),
  mobile: z.string().regex(/^09\d{9}$/, 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود'),
})

export type TestSmsValues = z.infer<typeof testSmsSchema>

/**
 * بدنهٔ ساخت کمپین (کارت ۰۶). برخلاف `apps/mizban/lib/validations/sms.ts`: `eventId` ندارد
 * (اعتبار دوره‌ای ندارد) و `kind`/`audience` enum ثابت میزبان با `purpose` آزاد جایگزین شده.
 * انتخاب گیرنده (FILTER/MANUAL/UNION، DESIGN_SUMMARY.md §۴) ساختار جدا و پیچیده‌تری دارد که به
 * دامنهٔ `lib/sms/recipients.ts` (کارت ۰۶) تعلق دارد، نه این فایل — این schema فقط ابرداده و
 * متغیرهای متن کمپین را می‌پوشاند.
 */
export const createSmsCampaignSchema = z.object({
  title: z.string().trim().min(1, 'عنوان کمپین الزامی است'),
  purpose: z.string().min(1, 'موضوع پیامک الزامی است'),
  params: z.record(z.string(), z.string()).default({}),
  dryRun: z.boolean().default(false),
})

export type CreateSmsCampaignValues = z.infer<typeof createSmsCampaignSchema>
