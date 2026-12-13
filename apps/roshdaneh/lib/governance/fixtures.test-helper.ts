import bcrypt from 'bcryptjs'
import { db } from '@/bonyad/lib/db'

export const governanceTestPassword = 'synthetic-P2-current-password'
export const governanceTestHash = bcrypt.hashSync(governanceTestPassword, 4)

export function seedLevelTwo(userId: string, organizationId: string, reviewedById = 'synthetic-independent-reviewer') {
  return db.registrationApplication.create({ data: {
    userId, organizationId, status: 'APPROVED', reviewedById, reviewedAt: new Date(),
    membershipKind: 'PERSONAL', membershipReason: 'Synthetic governance fixture', consentAt: new Date(),
    identityDocument: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), identityDocumentMime: 'image/png',
  } })
}
