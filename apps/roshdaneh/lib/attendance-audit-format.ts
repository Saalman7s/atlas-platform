export const attendanceAuditActionLabels: Record<string, string> = {
  MEMBER_ADD: 'افزودن عضو',
  MEMBER_ROLE: 'تغییر نقش عضو',
  MEMBER_REMOVE: 'حذف عضو',
  MEMBER_STATUS: 'تغییر وضعیت عضویت',
  SUBDIVISION_CREATE: 'ایجاد بخش باشگاه',
  SUBDIVISION_EDIT: 'ویرایش بخش باشگاه',
  SUBDIVISION_ASSIGN: 'تخصیص عضو به بخش',
  SUBDIVISION_UNASSIGN: 'لغو تخصیص عضو از بخش',
  CREATE: 'ثبت جلسه',
  UPDATE: 'ویرایش جلسه',
  DELETE: 'حذف جلسه',
  ARCHIVE: 'بایگانی جلسه',
  EXCUSE_APPROVE: 'تأیید عذر',
  EXCUSE_REJECT: 'رد عذر',
}

const roleLabels: Record<string, string> = { MEMBER: 'عضو', MANAGER: 'مدیر', OWNER: 'مالک' }

const attendanceStatusLabels: Record<string, string> = {
  PRESENT: 'حاضر',
  ABSENT: 'غایب',
  LATE: 'با تأخیر',
  EXCUSED: 'موجه',
}

export type AuditChange = {
  field: 'title' | 'sessionDate' | 'startTime' | 'arrivalTime' | 'status' | 'lateMinutes' | 'note'
  userName?: string
  from: string
  to: string
}

const changeFieldLabels: Record<AuditChange['field'], string> = {
  title: 'عنوان',
  sessionDate: 'تاریخ',
  startTime: 'شروع',
  status: '',
  arrivalTime: 'زمان ورود',
  lateMinutes: 'دقیقهٔ تأخیر',
  note: 'یادداشت',
}

function changeValue(change: AuditChange, value: string): string {
  if (change.field === 'lateMinutes') return value ? `${value} دقیقه` : '—'
  if (change.field === 'note') return value || '—'
  if (!value) return '—'
  if (change.field === 'status') return attendanceStatusLabels[value] ?? value
  if (change.field === 'sessionDate') {
    const date = new Date(`${value}T00:00:00.000Z`)
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('fa-IR', { dateStyle: 'medium', timeZone: 'UTC' })
  }
  return value
}

export function describeAuditChange(change: AuditChange): string {
  const label = change.field === 'status' ? (change.userName ?? 'عضو') : changeFieldLabels[change.field]
  return `${label}: ${changeValue(change, change.from)} ← ${changeValue(change, change.to)}`
}

export function auditRoleLabel(value: unknown): string {
  return typeof value === 'string' ? roleLabels[value] ?? value : '؟'
}

export function describeAudit(log: { action: string; details: Record<string, unknown> | null }): string {
  const details = log.details ?? {}
  if (log.action === 'MEMBER_ROLE') {
    const name = typeof details.userName === 'string' ? details.userName : 'عضو'
    return `${name}: ${auditRoleLabel(details.fromRole)} ← ${auditRoleLabel(details.toRole)}`
  }
  if (log.action === 'MEMBER_ADD') {
    const name = typeof details.userName === 'string' ? details.userName : 'عضو'
    return `افزودن ${name} (${auditRoleLabel(details.role)})`
  }
  if (log.action === 'MEMBER_REMOVE') {
    const name = typeof details.userName === 'string' ? details.userName : 'عضو'
    return `حذف ${name} (${auditRoleLabel(details.role)})`
  }
  if (log.action === 'EXCUSE_APPROVE' || log.action === 'EXCUSE_REJECT') {
    const name = typeof details.userName === 'string' ? details.userName : ''
    return name ? `عذر ${name}` : ''
  }
  const changes = Array.isArray(details.changes) ? (details.changes as AuditChange[]) : []
  if (changes.length) return changes.map(describeAuditChange).join('؛ ')
  if (typeof details.title === 'string') return details.title
  return ''
}
