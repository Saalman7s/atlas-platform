import bcrypt from 'bcryptjs'
import { db as foundation, type Prisma as FoundationPrisma } from '@/bonyad/lib/db'
import { db as social, type Prisma as SocialPrisma } from '@/lib/db'
import { GovernanceError } from './errors'

type Source = 'social' | 'foundation'
export type Reauthentication = Awaited<ReturnType<typeof verifyCurrentPassword>>

// A mirrored account signs in against its social password. Never accept a stale mirror hash.
async function currentCredential(id: string, domain: Source, clients: { foundation?: FoundationPrisma.TransactionClient; social?: SocialPrisma.TransactionClient } = {}) {
  const socialUser = await (clients.social ?? social).user.findUnique({
    where: { id }, select: { password: true, accountStatus: true, isActive: true },
  })
  if (socialUser) return socialUser.isActive && socialUser.accountStatus === 'active' ? { source: 'social' as const, hash: socialUser.password } : null
  if (domain === 'social') return null
  const user = await (clients.foundation ?? foundation).user.findUnique({ where: { id }, select: { password: true, isActive: true } })
  return user?.isActive ? { source: 'foundation' as const, hash: user.password } : null
}

export async function verifyCurrentPassword(id: string, domain: Source, password: unknown) {
  if (typeof password !== 'string' || password.length === 0) throw new GovernanceError('REAUTH_REQUIRED')
  if (Buffer.byteLength(password, 'utf8') > 72) throw new GovernanceError('REAUTH_INVALID')
  const credential = await currentCredential(id, domain)
  if (!credential) throw new GovernanceError('FORBIDDEN')
  const key = `${credential.source}:${id}`
  const now = new Date()
  const stale = new Date(now.getTime() - 5 * 60_000)
  const [reservation] = await foundation.$queryRaw<{ windowStart: Date }[]>`
    INSERT INTO "GovernanceReauthBudget" ("id", "windowStart", "attempts") VALUES (${key}, ${now}, 1)
    ON CONFLICT ("id") DO UPDATE SET
      "attempts" = CASE WHEN "GovernanceReauthBudget"."windowStart" <= ${stale} THEN 1 ELSE "GovernanceReauthBudget"."attempts" + 1 END,
      "windowStart" = CASE WHEN "GovernanceReauthBudget"."windowStart" <= ${stale} THEN ${now} ELSE "GovernanceReauthBudget"."windowStart" END
    WHERE "GovernanceReauthBudget"."windowStart" <= ${stale} OR "GovernanceReauthBudget"."attempts" < 5
    RETURNING "windowStart"
  `
  if (!reservation) throw new GovernanceError('REAUTH_LIMIT')
  if (!await bcrypt.compare(password, credential.hash)) throw new GovernanceError('REAUTH_INVALID')
  await foundation.governanceReauthBudget.updateMany({
    where: { id: key, windowStart: reservation.windowStart, attempts: { gt: 0 } }, data: { attempts: { decrement: 1 } },
  })
  // The confirmation belongs to this request only and is never serialized.
  return {
    async assertCurrent(clients: { foundation?: FoundationPrisma.TransactionClient; social?: SocialPrisma.TransactionClient } = {}) {
      const current = await currentCredential(id, domain, clients)
      if (!current || current.source !== credential.source || current.hash !== credential.hash) throw new GovernanceError('GOVERNANCE_CONFLICT')
    },
  }
}
