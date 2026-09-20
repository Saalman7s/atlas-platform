// رجیستری قالب‌ها — نقطه‌ی واحد map کردن templateKey به کامپوننت. هم page.tsx (سرور) و
// هم پیش‌نمایش app/dashboard/resume (کلاینت) از همین‌جا می‌خوانند تا هرگز واگرا نشوند.
import { DEFAULT_RESUME_TEMPLATE, type ResumeTemplateKey } from '@/lib/resume/constants'
import { ClassicTemplate } from './classic'
import { ModernTemplate } from './modern'
import { MinimalTemplate } from './minimal'
import { ElegantTemplate } from './elegant'
import type { ResumeTemplateProps } from './types'

export type { ResumeTemplateProps } from './types'

const TEMPLATE_COMPONENTS: Record<ResumeTemplateKey, (props: ResumeTemplateProps) => React.ReactElement> = {
  classic: ClassicTemplate,
  modern: ModernTemplate,
  minimal: MinimalTemplate,
  elegant: ElegantTemplate,
}

export function getResumeTemplate(templateKey: string): (props: ResumeTemplateProps) => React.ReactElement {
  return TEMPLATE_COMPONENTS[templateKey as ResumeTemplateKey] ?? TEMPLATE_COMPONENTS[DEFAULT_RESUME_TEMPLATE]
}

export { ClassicTemplate, ModernTemplate, MinimalTemplate, ElegantTemplate }
