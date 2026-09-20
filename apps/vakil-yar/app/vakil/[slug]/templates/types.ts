import type { ResumeProfile } from '../components/types'

// پراپ مشترک هر چهار قالب — همه‌شان همین امضا را می‌گیرند تا در page.tsx و در
// پیش‌نمایش داشبورد (app/dashboard/resume) قابل‌جایگزینی باشند. هیچ قالبی نباید
// state/hook داشته باشد تا هم در Server Component (صفحه‌ی عمومی) و هم در پیش‌نمایش
// کلاینت‌ساید داشبورد قابل استفاده بماند.
export interface ResumeTemplateProps {
  profile: ResumeProfile
  roleKey: string
}
