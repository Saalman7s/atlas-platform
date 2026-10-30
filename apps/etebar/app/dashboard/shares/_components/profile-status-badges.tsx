'use client'

import { Badge } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'

/** badge «کامل‌بودن» و «تأیید» پروفایل سهامدار — هم‌الگو با IdentityBadge */
export function ProfileStatusBadges({ complete, confirmed }: { complete: boolean; confirmed: boolean }) {
  const { t } = useTranslation()
  return (
    <>
      <Badge variant={complete ? 'success' : 'warning'} appearance="light" size="sm" data-testid="profile-complete-badge">
        {complete ? t('shares.holders.badge.complete') : t('shares.holders.badge.incomplete')}
      </Badge>
      <Badge variant={confirmed ? 'success' : 'secondary'} appearance="light" size="sm" data-testid="profile-confirmed-badge">
        {confirmed ? t('shares.holders.badge.confirmed') : t('shares.holders.badge.notConfirmed')}
      </Badge>
    </>
  )
}
