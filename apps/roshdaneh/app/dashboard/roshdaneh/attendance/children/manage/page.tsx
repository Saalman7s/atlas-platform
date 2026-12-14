import { notFound } from 'next/navigation'
import { canAccessOrganization, getClubScope, guardianLinksManage } from '@/bonyad/lib/clubs/access'
import GuardianManagement from './guardian-management'

export default async function ManageGuardianLinksPage() {
  const scope = await getClubScope()
  if (!scope?.levelTwoVerified || !canAccessOrganization(scope, guardianLinksManage)) notFound()
  return <GuardianManagement />
}
