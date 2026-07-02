import { z } from 'zod'

export const cardNumberSchema = z.coerce
  .number({ message: 'شماره کارت باید عدد باشد' })
  .int('شماره کارت باید عدد صحیح باشد')
  .positive('شماره کارت نامعتبر است')

export const registerEntrySchema = z.object({
  cardNumber: cardNumberSchema,
})

export type RegisterEntryValues = z.infer<typeof registerEntrySchema>
