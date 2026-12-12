import { z } from 'zod'
import { nationalCodeSchema } from '@/bonyad/lib/hosting/validations/reception'

export const surveyLookupSchema = z.object({
  nationalCode: nationalCodeSchema,
  ref: z.string().optional(),
  eventSlug: z.string().optional(),
})

export type SurveyLookupValues = z.infer<typeof surveyLookupSchema>

export const surveySubmitSchema = z.object({
  nationalCode: nationalCodeSchema,
  ref: z.string().optional(),
  eventSlug: z.string().optional(),
  overallScore: z.number().int().min(1).max(5),
  npsScore: z.number().int().min(0).max(10),
  wouldReturn: z.boolean(),
  howHeard: z.string().trim().max(200).optional().or(z.literal('')),
  comment: z.string().trim().max(1000).optional().or(z.literal('')),
  answers: z.array(
    z.object({
      topicId: z.string().min(1),
      score: z.number().int().min(1).max(5),
    })
  ),
})

export type SurveySubmitValues = z.infer<typeof surveySubmitSchema>

export const createSurveyTopicSchema = z.object({
  title: z.string().trim().min(2, 'عنوان باید حداقل ۲ کاراکتر باشد').max(150),
  parentId: z.string().optional().nullable(),
  order: z.number().int().default(0),
})

export type CreateSurveyTopicValues = z.infer<typeof createSurveyTopicSchema>

export const updateSurveyTopicSchema = z.object({
  title: z.string().trim().min(2, 'عنوان باید حداقل ۲ کاراکتر باشد').max(150).optional(),
  order: z.number().int().optional(),
  active: z.boolean().optional(),
})

export type UpdateSurveyTopicValues = z.infer<typeof updateSurveyTopicSchema>
