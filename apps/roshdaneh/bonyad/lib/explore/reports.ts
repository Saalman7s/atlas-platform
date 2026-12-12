import { z } from 'zod'

export const reportInputSchema = z.object({
  reason: z.enum(['SPAM', 'HARASSMENT', 'INAPPROPRIATE', 'MISINFORMATION', 'OTHER']),
  details: z.string().trim().max(1000).optional().default(''),
}).refine((value) => value.reason !== 'OTHER' || value.details.length >= 10, {
  message: 'برای گزینهٔ سایر، توضیح کوتاهی بنویسید.',
})

export const reportDecisionSchema = z.object({
  decision: z.enum(['HIDE_POST', 'DISMISS']),
  reviewNote: z.string().trim().max(1000).optional().default(''),
})
