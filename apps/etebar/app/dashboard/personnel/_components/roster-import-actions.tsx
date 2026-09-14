'use client'

import Link from 'next/link'
import { Button, KeenIcon } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'

/** دکمه‌های ورود لیست کارکنان در لیست پرسنل — نمایش فقط برای ROSTER_IMPORT_ROLES (صفحهٔ سرور تصمیم می‌گیرد) */
export function RosterImportActions() {
  const { t } = useTranslation()
  return (
    <>
      <Link href="/dashboard/personnel/roster-import/history">
        <Button variant="outline" size="sm" data-testid="roster-import-history-button">
          <KeenIcon icon="time" className="me-2 text-sm" />
          {t('rosterImport.historyButton')}
        </Button>
      </Link>
      <Link href="/dashboard/personnel/roster-import">
        <Button variant="secondary" size="sm" data-testid="roster-import-button">
          <KeenIcon icon="people" className="me-2 text-sm" />
          {t('rosterImport.openButton')}
        </Button>
      </Link>
    </>
  )
}
