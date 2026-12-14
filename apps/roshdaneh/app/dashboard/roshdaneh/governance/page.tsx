import { notFound } from 'next/navigation'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import ScopedGovernance from './scoped-governance'

export default async function ScopedGovernancePage() {
  const scope = await getClubScope()
  if (!scope) notFound()
  return <ScopedGovernance />
}
