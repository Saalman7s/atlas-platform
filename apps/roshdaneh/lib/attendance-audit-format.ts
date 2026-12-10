export const attendanceAuditActionLabels: Record<string, string> = {
  MEMBER_ADD: 'افزودن عضو',
  MEMBER_ROLE: 'تغییر نقش عضو',
  MEMBER_REMOVE: 'حذف عضو',
  CREATE: 'ثبت جلسه',
  UPDATE: 'ویرایش جلسه',
  DELETE: 'حذف جلسه',
  EXCUSE_APPROVE: 'تأیید عذر',
  EXCUSE_REJECT: 'رد عذر',
}

const roleLabels: Record<string, string> = { MEMBER: 'عضو', MANAGER: 'مدیر', OWNER: 'مالک' }

export function auditRoleLabel(value: unknown): string {
  return typeof value === 'string' ? roleLabels[value] ?? value : '؟'
}

export function describeAudit(log: { action: string; details: Record<string, unknown> | null; subjectName?: string | null }): string {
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
    const name = typeof details.userName === 'string' ? details.userName : log.subjectName
    return name ? `عذر ${name}` : ''
  }
  if (typeof details.title === 'string') return details.title
  return ''
}
