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
