import { redirect } from 'next/navigation'
import { getClubScope } from '@/lib/clubs/access'
import ExploreReportsManager from './reports-manager'

export default async function ExploreReportsPage() {
  const scope = await getClubScope()
  if (!scope || !['ADMIN', 'SUPER_ADMIN'].includes(scope.role)) redirect('/dashboard')
  return <ExploreReportsManager />
}
