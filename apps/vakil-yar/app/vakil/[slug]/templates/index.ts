// رجیستری قالب‌ها — نقطه‌ی واحد map کردن templateKey به کامپوننت. هم page.tsx (سرور) و
// هم پیش‌نمایش app/dashboard/resume (کلاینت) از همین‌جا می‌خوانند تا هرگز واگرا نشوند.
import { DEFAULT_RESUME_TEMPLATE, type ResumeTemplateKey } from '@/lib/resume/constants'
import { ClassicTemplate } from './classic'
import { ModernTemplate } from './modern'
import { MinimalTemplate } from './minimal'
import { ElegantTemplate } from './elegant'
import type { ResumeTemplateProps } from './types'

export type { ResumeTemplateProps } from './types'

// export می‌شود تا فراخوان‌هایی که کامپوننت را مستقیم به‌عنوان تگ JSX رندر می‌کنند
// (مثل app/vakil/[slug]/page.tsx) بتوانند به‌جای صدا زدن یک تابع، مستقیم از روی این
// رجیستری ایندکس بزنند. eslint-plugin-react-hooks (قاعده‌ی react-hooks/static-components)
// هر CallExpression که نتیجه‌اش به‌عنوان تگ JSX رندر شود را «ساخت کامپوننت حین رندر»
// فرض می‌کند — حتی وقتی تابع صرفاً یک entry ثابت از یک Record برمی‌گرداند. ایندکس مستقیم
// روی رجیستری (بدون لایه‌ی تابع) این هشدار کاذب را ندارد چون CallExpression نیست.
export const TEMPLATE_COMPONENTS: Record<ResumeTemplateKey, (props: ResumeTemplateProps) => React.ReactElement> = {
  classic: ClassicTemplate,
  modern: ModernTemplate,
  minimal: MinimalTemplate,
  elegant: ElegantTemplate,
}

export function getResumeTemplate(templateKey: string): (props: ResumeTemplateProps) => React.ReactElement {
  return TEMPLATE_COMPONENTS[templateKey as ResumeTemplateKey] ?? TEMPLATE_COMPONENTS[DEFAULT_RESUME_TEMPLATE]
}

export { ClassicTemplate, ModernTemplate, MinimalTemplate, ElegantTemplate }
