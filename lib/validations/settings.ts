import { z } from 'zod'

export const updateSettingSchema = z.object({
  key: z.string().min(1),
  value: z.string(),
})

export const bulkUpdateSettingsSchema = z.object({
  settings: z.array(updateSettingSchema).min(1),
})

export type BulkUpdateSettingsValues = z.infer<typeof bulkUpdateSettingsSchema>
