

// Ensure a system "attendance bot" user exists; used as the sender for
// automated attendance messages in the messaging system.
export async function ensureAttendanceBot() {
  const username = 'attendance-bot'
  const { db } = await import('@/lib/db')
  const existing = await db.user.findUnique({ where: { username }, select: { id: true } })
  if (existing) return existing.id

  const created = await db.user.create({
    data: {
      username,
      email: 'attendance-bot@roshdaneh.local',
      phone: null,
      password: '!',
      displayName: 'ربات اطلاع‌رسانی حضور غیاب',
      role: 'guide',
      isActive: true,
      approvalStatus: 'approved',
      accountStatus: 'active',
      profileData: { isBot: true },
    },
    select: { id: true },
  })
  return created.id
}

export function attendanceRecipientsOf(profileData: unknown): string[] {
  if (!profileData || typeof profileData !== 'object' || Array.isArray(profileData)) return []
  const value = (profileData as Record<string, unknown>).attendanceRecipients
  if (!Array.isArray(value)) return []
  return value.filter((x): x is string => typeof x === 'string')
}

// Bridge a bonyad (hosting) user to the matching roshdaneh user. First checks
// the UserIdentityMap table (durable mapping); on miss, falls back to
// case-insensitive email then phone, and stores a new mapping for next time.
// Hardened: verifies the mapped user still matches by email; re-matches if not.
export async function findRoshdanehUser(bonyadUserId: string, creator: { email?: string | null; phone?: string | null }) {
  if (!bonyadUserId) {
    console.warn('[attendance] findRoshdanehUser called with empty bonyadUserId')
    return null
  }

  const roshdanehDb = (await import('@/lib/db')).db

  // 1. Durable mapping
  const mapped = await roshdanehDb.userIdentityMap.findUnique({ where: { bonyadUserId }, select: { roshdanehUserId: true } })
  if (mapped) {
    const user = await roshdanehDb.user.findUnique({ where: { id: mapped.roshdanehUserId }, select: { id: true, profileData: true, email: true } })
    if (user) {
      // Verify the mapping still matches by email (if both sides have one).
      const emailMatches = !creator.email || !user.email || creator.email.toLowerCase() === user.email.toLowerCase()
      if (emailMatches) return { id: user.id, profileData: user.profileData }
      console.warn('[attendance] mapped user email no longer matches; re-matching', { bonyadUserId })
    }
  }

  // 2. Fallback: email (case-insensitive) then phone
  let user = null
  if (creator.email) {
    user = await roshdanehDb.user.findFirst({ where: { email: { equals: creator.email, mode: 'insensitive' } }, select: { id: true, profileData: true } })
  }
  if (!user && creator.phone) {
    user = await roshdanehDb.user.findFirst({ where: { phone: creator.phone }, select: { id: true, profileData: true } })
  }

  if (user) {
    // Store/refresh mapping for future lookups (best-effort).
    try {
      await roshdanehDb.userIdentityMap.upsert({
        where: { bonyadUserId },
        update: { roshdanehUserId: user.id },
        create: { bonyadUserId, roshdanehUserId: user.id },
      })
    } catch (e) {
      console.warn('[attendance] failed to store user mapping', e instanceof Error ? e.message : e)
    }
    return user
  }

  console.warn('[attendance] no roshdaneh user matched for bonyad user', { bonyadUserId, email: creator.email ?? null, phone: creator.phone ?? null })
  return null
}
