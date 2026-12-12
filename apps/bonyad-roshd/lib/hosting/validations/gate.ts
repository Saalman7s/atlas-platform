import { z } from 'zod'

export const cardNumberSchema = z.coerce
  .number({ message: 'شماره کارت باید عدد باشد' })
  .int('شماره کارت باید عدد صحیح باشد')
  .positive('شماره کارت نامعتبر است')

export const registerEntrySchema = z.object({
  cardNumber: cardNumberSchema,
})

export type RegisterEntryValues = z.infer<typeof registerEntrySchema>

export const scanCardSchema = z.object({
  cardNumber: cardNumberSchema,
})

export type ScanCardValues = z.infer<typeof scanCardSchema>

export const gateExitSchema = z.discriminatedUnion('mode', [
  z.object({
    cardNumber: cardNumberSchema,
    mode: z.literal('TEMPORARY'),
    hoursUntilReturn: z.coerce.number({ message: 'ساعت بازگشت باید عدد باشد' }).min(1).max(72),
  }),
  z.object({
    cardNumber: cardNumberSchema,
    mode: z.literal('FULL'),
    scope: z.enum(['PERSON', 'GROUP', 'MEMBERS']),
    memberPersonIds: z.array(z.string()).optional(),
  }),
])

export type GateExitValues = z.infer<typeof gateExitSchema>

export const exitGroupMembersSchema = z.object({
  personIds: z.array(z.string()).min(1, 'حداقل یک نفر باید انتخاب شود'),
})

export type ExitGroupMembersValues = z.infer<typeof exitGroupMembersSchema>
