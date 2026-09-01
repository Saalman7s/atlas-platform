// ماتریس واحد (roleKey × tier) → Set<Capability>. جابه‌جایی یک فیچر بین دو طرح یعنی
// ویرایش همین فایل — هیچ‌جای دیگر کد نباید `if (tier === 'PRO')` بنویسد.
// منبع فهرست قابلیت‌ها: docs/vakil-yar/PROJECT_CONTEXT.md §۴ (ماتریس دسترسی)
import { RoleKey, Tier } from '@/lib/db'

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

const CAPABILITIES: Record<RoleKey, Record<Tier, Set<Capability>>> = {
  TRAINEE: {
    BASIC: new Set([
      'case.view.assigned', 'case.manage.own', 'session.view', 'checklist.manage', 'lawreference.search',
    ]),
    PRO: new Set([
      'case.view.assigned', 'case.manage.own', 'session.view', 'checklist.manage', 'lawreference.search',
      'case.report.personal', 'barcode.scan', 'voice.note.use',
    ]),
  },
  INDEPENDENT: {
    BASIC: new Set(['case.manage.own', 'client.manage', 'finance.simple.manage']),
    PRO: new Set([
      'case.manage.own', 'client.manage', 'finance.simple.manage',
      'case.report.chart', 'booking.link.manage', 'client.sms.reminder',
      'letterhead.custom.upload', 'businesscard.digital.use', 'document.archive.manage',
      'video.conference.use', 'barcode.scan', 'voice.assistant.use',
    ]),
  },
  SUPERVISOR: {
    BASIC: new Set(['trainee.manage', 'case.assign', 'case.view.office']),
    PRO: new Set([
      'trainee.manage', 'case.assign', 'case.view.office',
      'task.manage', 'accounting.integrated.manage', 'client.finance.manage',
      'chat.internal.use', 'client.notify', 'bi.dashboard.view',
      'attendance.manage', 'payroll.basic.calculate', 'staff.manage',
    ]),
  },
  // STAFF از ماتریس ثابت هیچ قابلیتی نمی‌گیرد — فقط از PermissionGrant (دسترسی سفارشی سرپرست)
  STAFF: { BASIC: new Set(), PRO: new Set() },
}

export function roleCapabilities(roleKey: RoleKey, tier: Tier): Set<Capability> {
  return CAPABILITIES[roleKey][tier]
}
