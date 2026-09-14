import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/current-user'
import { ROSTER_IMPORT_ROLES } from '@/lib/personnel/roster-import/server'
import { RosterImportWizard } from './_components/roster-import-wizard'

export const metadata = { title: 'ورود لیست کارکنان و غیبت | سامانه مدیریت اعتبارات' }

export default async function RosterImportPage() {
  const user = await requireRole(ROSTER_IMPORT_ROLES).catch(() => null)
  if (!user) redirect('/dashboard')
  return <RosterImportWizard />
}
