import type { AttendanceStatus, MemberListType, RosterListType, RosterStatus } from './roster-import/types'

/**
 * مقدار «لیست» برای badge و فیلتر لیست پرسنل (§۷.۱ «نمایش»): LISTED → نوع لیست؛ REMOVED و
 * NOT_LISTED خودشان. کلید ترجمه: `personnel.roster.status.<key>`.
 */
export type RosterDisplayKey = MemberListType | 'REMOVED' | 'NOT_LISTED'

export const ROSTER_FILTER_VALUES: readonly RosterDisplayKey[] = ['PERMANENT', 'DIRECT_CONTRACT', 'CONTRACTOR', 'REMOVED', 'NOT_LISTED']
export const ATTENDANCE_FILTER_VALUES: readonly AttendanceStatus[] = ['PRESENT', 'ABSENT', 'ON_MISSION']

export function rosterDisplayKey(rosterStatus: RosterStatus, rosterListType: RosterListType | null): RosterDisplayKey {
  if (rosterStatus === 'LISTED' && rosterListType && rosterListType !== 'ATTENDANCE') return rosterListType
  return rosterStatus === 'REMOVED' ? 'REMOVED' : 'NOT_LISTED'
}

/** فیلتر «لیست» → شرط Prisma روی `Personnel` (مقدار ناشناخته → بدون فیلتر) */
export function rosterFilterWhere(
  value: string | null | undefined,
): { rosterStatus?: RosterStatus; rosterListType?: MemberListType } {
  if (value === 'PERMANENT' || value === 'DIRECT_CONTRACT' || value === 'CONTRACTOR') {
    return { rosterStatus: 'LISTED', rosterListType: value }
  }
  if (value === 'REMOVED' || value === 'NOT_LISTED') return { rosterStatus: value }
  return {}
}

export function attendanceFilterWhere(value: string | null | undefined): { attendanceStatus?: AttendanceStatus } {
  return ATTENDANCE_FILTER_VALUES.includes(value as AttendanceStatus) ? { attendanceStatus: value as AttendanceStatus } : {}
}

export const ROSTER_BADGE_VARIANT: Record<RosterDisplayKey, 'success' | 'destructive' | 'secondary'> = {
  PERMANENT: 'success',
  DIRECT_CONTRACT: 'success',
  CONTRACTOR: 'success',
  REMOVED: 'destructive',
  NOT_LISTED: 'secondary',
}

export const ATTENDANCE_BADGE_VARIANT: Record<AttendanceStatus, 'success' | 'destructive' | 'info'> = {
  PRESENT: 'success',
  ABSENT: 'destructive',
  ON_MISSION: 'info',
}
