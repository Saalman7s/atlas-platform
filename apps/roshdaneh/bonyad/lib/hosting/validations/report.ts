import { z } from 'zod'
import { REPORT_SECTION_IDS } from '@/bonyad/lib/hosting/constants/report'

export const saveReportSectionsSchema = z.object({
  sections: z.array(z.enum(REPORT_SECTION_IDS)),
})

export type SaveReportSectionsValues = z.infer<typeof saveReportSectionsSchema>
