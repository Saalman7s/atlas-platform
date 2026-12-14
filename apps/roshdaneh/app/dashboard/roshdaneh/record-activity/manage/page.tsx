import { notFound } from 'next/navigation'
import { getSocialAdministrator } from '@/lib/governance/social-admin'
import { GovernanceError } from '@/lib/governance/errors'
import { ActivityCatalogManager } from './activity-catalog-manager'

export default async function ActivityCatalogManagementPage() {
  const admin = await getSocialAdministrator().catch((error: unknown) => {
    if (error instanceof GovernanceError) return null
    throw error
  })
  if (!admin?.canManageActivityCatalog) notFound()
  return <ActivityCatalogManager />
}
