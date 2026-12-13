import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { db } from '@/lib/db'
import { findRoshdanehUser } from './attendance-bot'

describe('findRoshdanehUser (DB-backed)', () => {
  const bonyadUserId = `test-bonyad-${Date.now()}`
  const email = `test-bridge-${Date.now()}@example.com`
  let roshdanehUserId: string

  beforeAll(async () => {
    const u = await db.user.create({
      data: {
        username: `testbridge${Date.now()}`,
        email,
        password: '!',
        role: 'personal',
        approvalStatus: 'approved',
        accountStatus: 'active',
      },
      select: { id: true },
    })
    roshdanehUserId = u.id
  })

  afterAll(async () => {
    if (bonyadUserId) await db.userIdentityMap.deleteMany({ where: { bonyadUserId } })
    if (roshdanehUserId) await db.user.deleteMany({ where: { id: roshdanehUserId } })
  })

  it('falls back to email on first call and creates a mapping', async () => {
    const found = await findRoshdanehUser(bonyadUserId, { email })
    expect(found).not.toBeNull()
    expect(found!.id).toBe(roshdanehUserId)

    const mapping = await db.userIdentityMap.findUnique({ where: { bonyadUserId } })
    expect(mapping).not.toBeNull()
    expect(mapping!.roshdanehUserId).toBe(roshdanehUserId)
  })

  it('uses the durable mapping on second call', async () => {
    const found = await findRoshdanehUser(bonyadUserId, { email })
    expect(found).not.toBeNull()
    expect(found!.id).toBe(roshdanehUserId)
  })

  it('re-matches when email drifts (no user for new email -> null, mapping unchanged)', async () => {
    const found = await findRoshdanehUser(bonyadUserId, { email: 'drifted@example.com' })
    expect(found).toBeNull()
    const mapping = await db.userIdentityMap.findUnique({ where: { bonyadUserId } })
    expect(mapping).not.toBeNull()
    expect(mapping!.roshdanehUserId).toBe(roshdanehUserId)
  })

  it('returns null when no user matches', async () => {
    const found = await findRoshdanehUser(`nonexistent-${Date.now()}`, { email: 'no-such-user-xyz@example.com' })
    expect(found).toBeNull()
  })

  it('guards empty bonyadUserId', async () => {
    const found = await findRoshdanehUser('', { email })
    expect(found).toBeNull()
  })
})
