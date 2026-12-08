import { z } from 'zod'
import { IssueCategory, IssueSeverity, IssueStatus } from '@/bonyad/lib/hosting/db'

export const createIssueSchema = z.object({
  category: z.enum(IssueCategory),
  severity: z.enum(IssueSeverity).default('MEDIUM'),
  title: z.string().trim().min(2, 'عنوان باید حداقل ۲ کاراکتر باشد').max(200),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
})

export type CreateIssueValues = z.infer<typeof createIssueSchema>

export const updateIssueSchema = z.object({
  category: z.enum(IssueCategory).optional(),
  severity: z.enum(IssueSeverity).optional(),
  status: z.enum(IssueStatus).optional(),
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
})

export type UpdateIssueValues = z.infer<typeof updateIssueSchema>
