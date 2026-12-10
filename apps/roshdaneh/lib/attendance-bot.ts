import { db } from '@/lib/db'

// Ensure a system "attendance bot" user exists; used as the sender for
// automated attendance messages in the messaging system.
export async function ensureAttendanceBot() {
  const username = 'attendance-bot'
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
