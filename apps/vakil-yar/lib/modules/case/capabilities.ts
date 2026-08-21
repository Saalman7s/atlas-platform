// توصیفی/metadata — اجرای واقعی دسترسی با can()/lib/auth/capabilities.ts است، نه این فایل
// (رجوع به docs/vakil-yar/architecture/MODULES.md قدم ۲).
import type { ModuleCapability } from '../types'

export const caseCapabilities: ModuleCapability[] = [
  { key: 'case.manage.own', label: 'ثبت و مدیریت پرونده‌ی شخصی' },
  { key: 'case.view.assigned', label: 'مشاهده‌ی پرونده‌های ارجاعی' },
  { key: 'case.view.office', label: 'مشاهده‌ی همه‌ی پرونده‌های دفتر' },
  { key: 'case.assign', label: 'تخصیص پرونده به کارآموز' },
  { key: 'trainee.manage', label: 'تعریف کارآموز' },
]
