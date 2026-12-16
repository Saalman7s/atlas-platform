import { normalizePreferences, type ChannelPreferences } from '@atlas/notify'
import { db as foundationDb } from '@/bonyad/lib/db'

export async function getNotificationPreferences(userId: string): Promise<ChannelPreferences> {
  const row = await foundationDb.notificationPreference.findUnique({
    where: { userId },
    select: { channels: true },
  })
  return normalizePreferences(row?.channels)
}

export async function saveNotificationPreferences(userId: string, input: unknown): Promise<ChannelPreferences> {
  const channels = normalizePreferences(input)
  await foundationDb.notificationPreference.upsert({
    where: { userId },
    update: { channels },
    create: { userId, channels },
  })
  return channels
}
