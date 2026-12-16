import { db as bonyadDb } from '@/bonyad/lib/db'
import { db as roshdanehDb } from '@/lib/db'

export type Level2Identity = {
  approved: boolean
  organizationId: string | null
  clubs: string[]
}

export async function getLevel2Identity(userId: string): Promise<Level2Identity> {
  const [roshdanehUser, registration] = await Promise.all([
    roshdanehDb.user.findUnique({ where: { id: userId }, select: { approvalStatus: true, organizationId: true } }),
    bonyadDb.registrationApplication.findUnique({ where: { userId }, select: { status: true, organizationId: true, clubs: true } }),
  ])

  const approved = registration?.status === 'APPROVED' || roshdanehUser?.approvalStatus === 'approved'

  let organizationId = registration?.organizationId ?? roshdanehUser?.organizationId ?? null
  if (!organizationId) {
    const firstOrg = await bonyadDb.organization.findFirst({ where: { active: true }, select: { id: true }, orderBy: { createdAt: 'asc' } })
    organizationId = firstOrg?.id ?? null
  }

  let clubs: string[] = []
  if (registration?.clubs && registration.clubs.length > 0) {
    clubs = registration.clubs
  }

  return { approved, organizationId, clubs }
}
