'use client'

import { Badge } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import {
  ATTENDANCE_BADGE_VARIANT,
  ROSTER_BADGE_VARIANT,
  rosterDisplayKey,
} from '@/lib/personnel/roster-display'
import type { AttendanceStatus, RosterListType, RosterStatus } from '@/lib/personnel/roster-import/types'

type Size = 'sm' | 'md'

export function RosterBadge({
  rosterStatus,
  rosterListType,
  size = 'sm',
}: {
  rosterStatus: RosterStatus
  rosterListType: RosterListType | null
  size?: Size
}) {
  const { t } = useTranslation()
  const key = rosterDisplayKey(rosterStatus, rosterListType)
  return (
    <Badge variant={ROSTER_BADGE_VARIANT[key]} appearance="light" size={size} data-testid="roster-badge" data-value={key}>
      {t(`personnel.roster.status.${key}`)}
    </Badge>
  )
}

export function AttendanceBadge({ attendanceStatus, size = 'sm' }: { attendanceStatus: AttendanceStatus; size?: Size }) {
  const { t } = useTranslation()
  return (
    <Badge
      variant={ATTENDANCE_BADGE_VARIANT[attendanceStatus]}
      appearance="light"
      size={size}
      data-testid="attendance-badge"
      data-value={attendanceStatus}
    >
      {t(`personnel.attendance.status.${attendanceStatus}`)}
    </Badge>
  )
}
