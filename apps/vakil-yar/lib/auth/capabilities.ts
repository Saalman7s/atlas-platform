// فهرست قابلیت‌ها (تایپ) + موتور دسترسی — منطق واقعی در @atlas/entitlements و داده‌ی
// طرح‌ها در lib/auth/plans.ts است. جابه‌جایی یک قابلیت بین دو طرح یعنی ویرایش plans.ts؛
// هیچ‌جای دیگر کد نباید `if (planKey === 'golden')` بنویسد.
// منبع فهرست قابلیت‌ها: docs/vakil-yar/PROJECT_CONTEXT.md §۴ (ماتریس دسترسی)
export type Capability =
  // وکیل کارآموز
  | 'case.view.assigned'
  | 'session.view'
  | 'checklist.manage'
  | 'lawreference.search'
  | 'case.report.personal'
  | 'barcode.scan'
  | 'voice.note.use'
  // وکیل مستقل
  | 'case.manage.own'
  | 'client.manage'
  | 'finance.simple.manage'
  | 'case.report.chart'
  | 'booking.link.manage'
  | 'client.sms.reminder'
  | 'letterhead.custom.upload'
  | 'businesscard.digital.use'
  | 'document.archive.manage'
  | 'video.conference.use'
  | 'voice.assistant.use'
  // مشترک هر سه نقش — فقط طرح طلایی (قیمت طرح طلایی برای هر سه نقش یکسان است)
  | 'content.publish'
  // وکیل سرپرست
  | 'trainee.manage'
  | 'case.assign'
  | 'case.view.office'
  | 'task.manage'
  | 'accounting.integrated.manage'
  | 'client.finance.manage'
  | 'chat.internal.use'
  | 'client.notify'
  | 'bi.dashboard.view'
  | 'attendance.manage'
  | 'payroll.basic.calculate'
  | 'staff.manage'

export { planModel } from './plans'
