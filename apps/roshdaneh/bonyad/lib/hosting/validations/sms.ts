import { z } from 'zod'

export const smsProviderSchema = z.enum(['sms-ir', 'melipayamak'])

export const updateSmsSettingsSchema = z.object({
  publicBaseUrl: z.string().trim().url('آدرس نامعتبر است').optional().or(z.literal('')),
  smsProvider: smsProviderSchema.default('sms-ir'),
  smsApiKey: z.string().trim().optional().or(z.literal('')),
  smsLineNumber: z.string().trim().optional().or(z.literal('')),
  smsTemplates: z.record(z.string(), z.number().int()),
})

export type UpdateSmsSettingsValues = z.infer<typeof updateSmsSettingsSchema>

export const testSmsSchema = z.object({
  purpose: z.string().min(1),
  mobile: z.string().regex(/^09\d{9}$/, 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود'),
})

export type TestSmsValues = z.infer<typeof testSmsSchema>

export const createSmsCampaignSchema = z.object({
  eventId: z.string().min(1),
  kind: z.enum(['REGISTER', 'SURVEY']),
  audience: z.enum(['SUPERVISORS', 'ALL']).default('SUPERVISORS'),
})

export type CreateSmsCampaignValues = z.infer<typeof createSmsCampaignSchema>

export const updateSurveySettingsSchema = z.object({
  enableSurvey: z.boolean().optional(),
  surveyShareTemplate: z.string().trim().min(1, 'قالب نمی‌تواند خالی باشد').optional(),
})

export type UpdateSurveySettingsValues = z.infer<typeof updateSurveySettingsSchema>
