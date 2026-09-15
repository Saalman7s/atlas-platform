'use client'

import { Badge } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import { IDENTITY_BADGE_VARIANT } from '@/lib/personnel/identity-display'
import type { IdentityStatus } from '@/lib/identity/status'

type Size = 'sm' | 'md'

/** badge وضعیت احراز هویت پرسنل — هم‌الگو با `RosterBadge`/`AttendanceBadge` (§۷.۷) */
export function IdentityBadge({ status, size = 'sm' }: { status: IdentityStatus; size?: Size }) {
  const { t } = useTranslation()
  return (
    <Badge
      variant={IDENTITY_BADGE_VARIANT[status]}
      appearance="light"
      size={size}
      data-testid="identity-badge"
      data-value={status}
    >
      {t(`identity.status.${status}`)}
    </Badge>
  )
}
