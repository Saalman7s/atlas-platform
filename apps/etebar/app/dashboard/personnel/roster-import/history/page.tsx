import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/current-user'
import { ROSTER_IMPORT_ROLES } from '@/lib/personnel/roster-import/server'
import { RosterImportHistory } from '../_components/roster-import-history'

export const metadata = { title: 'تاریخچهٔ ورود لیست کارکنان | سامانه مدیریت اعتبارات' }

export default async function RosterImportHistoryPage() {
  const user = await requireRole(ROSTER_IMPORT_ROLES).catch(() => null)
  if (!user) redirect('/dashboard')
  return <RosterImportHistory />
}
