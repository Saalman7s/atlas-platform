import { normalizePreferences } from './preferences'
import type {
  ChannelAdapter,
  DispatchResult,
  NotifyChannel,
  NotifyEvent,
  NotifyRecipient,
} from './types'

export type DispatchInput = {
  event: NotifyEvent
  recipients: NotifyRecipient[]
  /** Per-user stored preferences (partial JSON is fine). */
  loadPreferences: (userId: string) => Promise<unknown>
  adapters: ChannelAdapter[]
  /** Optional hard limit from the caller (e.g. event policy). */
  allowedChannels?: NotifyChannel[]
}

/**
 * Dispatcher: for each recipient, intersect the event's preferred channels with the
 * available adapters and call only those adapters. Unselected channels are never invoked.
 */
export async function dispatchNotification(input: DispatchInput): Promise<DispatchResult[]> {
  const results: DispatchResult[] = []
  const allowed = input.allowedChannels ? new Set(input.allowedChannels) : null
  const adapterByChannel = new Map<NotifyChannel, ChannelAdapter>()
  for (const adapter of input.adapters) adapterByChannel.set(adapter.channel, adapter)

  for (const recipient of input.recipients) {
    const stored = await input.loadPreferences(recipient.userId).catch(() => null)
    const preferences = normalizePreferences(stored)
    const selected = preferences[input.event.type].filter((channel) => !allowed || allowed.has(channel))
    for (const channel of selected) {
      const adapter = adapterByChannel.get(channel)
      if (!adapter) {
        results.push({ userId: recipient.userId, channel, ok: false, error: 'adapter not available' })
        continue
      }
      try {
        const outcome = await adapter.send(input.event, recipient)
        results.push({ userId: recipient.userId, channel, ok: outcome.ok, error: outcome.error })
      } catch (error) {
        results.push({
          userId: recipient.userId,
          channel,
          ok: false,
          error: error instanceof Error ? error.message : 'send failed',
        })
      }
    }
  }
  return results
}
