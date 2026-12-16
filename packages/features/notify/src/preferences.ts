import {
  NOTIFY_CHANNELS,
  NOTIFY_EVENT_TYPES,
  type ChannelPreferences,
  type NotifyChannel,
  type NotifyEventType,
} from './types'

export const DEFAULT_CHANNELS: ChannelPreferences = {
  attendance: ['inapp', 'sms'],
  itekaf: ['inapp', 'sms'],
  message: ['inapp'],
  payment: ['inapp', 'sms'],
}

function isChannel(value: unknown): value is NotifyChannel {
  return typeof value === 'string' && (NOTIFY_CHANNELS as readonly string[]).includes(value)
}

function isEventType(value: unknown): value is NotifyEventType {
  return typeof value === 'string' && (NOTIFY_EVENT_TYPES as readonly string[]).includes(value)
}

function cleanChannels(value: unknown): NotifyChannel[] | null {
  if (!Array.isArray(value)) return null
  const seen = new Set<NotifyChannel>()
  for (const item of value) {
    if (isChannel(item)) seen.add(item)
  }
  return NOTIFY_CHANNELS.filter((channel) => seen.has(channel))
}

/** Complete preference map: defaults overridden by valid stored values. Partial users get defaults for missing event types. */
export function normalizePreferences(input: unknown): ChannelPreferences {
  const result: ChannelPreferences = {
    attendance: [...DEFAULT_CHANNELS.attendance],
    itekaf: [...DEFAULT_CHANNELS.itekaf],
    message: [...DEFAULT_CHANNELS.message],
    payment: [...DEFAULT_CHANNELS.payment],
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return result
  const record = input as Record<string, unknown>
  for (const key of Object.keys(record)) {
    if (!isEventType(key)) continue
    const channels = cleanChannels(record[key])
    if (channels) result[key] = channels
  }
  return result
}

/** Channels the dispatcher is allowed to use for one event type, per user preference. */
export function channelsForEvent(preferences: ChannelPreferences, eventType: NotifyEventType): NotifyChannel[] {
  return preferences[eventType]
}
