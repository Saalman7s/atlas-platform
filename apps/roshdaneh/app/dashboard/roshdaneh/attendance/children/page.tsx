import { canAccessOrganization, getClubScope, guardianLinksManage } from '@/bonyad/lib/clubs/access'
import GuardianDashboard from './guardian-dashboard'

export default async function ChildrenAttendancePage() {
  const scope = await getClubScope()
  return <GuardianDashboard canManage={Boolean(scope?.levelTwoVerified && canAccessOrganization(scope, guardianLinksManage))} />
}
