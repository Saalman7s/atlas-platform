// ثابت‌های فضای رزومه — رجوع به docs/vakil-yar/features/RESUME_SEO.md

export const SERVICE_METHODS = [
  { value: 'IN_PERSON', label: 'حضوری' },
  { value: 'PHONE', label: 'تلفنی' },
  { value: 'ONLINE', label: 'آنلاین' },
] as const

export type ServiceMethodValue = (typeof SERVICE_METHODS)[number]['value']

export function serviceMethodLabel(value: string): string {
  return SERVICE_METHODS.find((m) => m.value === value)?.label ?? value
}

// «پایه» وکیل از roleKey مشتق می‌شود — فیلد جدا در schema لازم نیست
export function lawyerLevelLabel(roleKey: string): string {
  if (roleKey === 'TRAINEE') return 'وکیل کارآموز'
  return 'وکیل پایه یک دادگستری'
}

// قالب‌های بصری صفحه‌ی عمومی رزومه — رجوع به
// docs/vakil-yar/features/resume-templates-and-content.md بخش الف.
// قاعده‌ی مهم: قالب فقط ظاهر (کلاس/چیدمان) را عوض می‌کند، نه ساختار معنایی HTML و نه
// خروجی JSON-LD را (آن‌ها در lib/resume/jsonld.ts مستقل از templateKey ساخته می‌شوند).
// انتخاب قالب برای همه‌ی طرح‌ها باز است — یک قلم ظاهری است، نه قابلیت فروشی.
export const RESUME_TEMPLATES = [
  { value: 'classic', label: 'کلاسیک', description: 'تک‌ستونه، رسمی — پیش‌فرض' },
  { value: 'modern', label: 'مدرن', description: 'دو‌ستونه با نوار کناری' },
  { value: 'minimal', label: 'ساده', description: 'بدون زمینه، تایپوگرافی‌محور' },
  { value: 'elegant', label: 'شکیل', description: 'دو‌ستونه با تیتر طلایی' },
] as const

export type ResumeTemplateKey = (typeof RESUME_TEMPLATES)[number]['value']
// تاپل ثابت (نه Array.map) تا z.enum بتواند بدون as any از رویش تایپ استنباط کند
export const RESUME_TEMPLATE_KEYS = ['classic', 'modern', 'minimal', 'elegant'] as const satisfies readonly ResumeTemplateKey[]
export const DEFAULT_RESUME_TEMPLATE: ResumeTemplateKey = 'classic'

export function isResumeTemplateKey(value: string): value is ResumeTemplateKey {
  return (RESUME_TEMPLATE_KEYS as readonly string[]).includes(value)
}

export function resumeTemplateLabel(value: string): string {
  return RESUME_TEMPLATES.find((t) => t.value === value)?.label ?? value
}
