export type NotifyChannel = 'inapp' | 'sms' | 'bale' | 'ita' | 'rubika'

export type NotifyEventType = 'attendance' | 'itekaf' | 'message' | 'payment'

export const NOTIFY_CHANNELS: readonly NotifyChannel[] = ['inapp', 'sms', 'bale', 'ita', 'rubika']

export const NOTIFY_EVENT_TYPES: readonly NotifyEventType[] = ['attendance', 'itekaf', 'message', 'payment']

export type ChannelPreferences = Record<NotifyEventType, NotifyChannel[]>

export type NotifyEvent = {
  id?: string
  type: NotifyEventType
  title: string
  body: string
  url?: string | null
  actorId: string
  clubId?: string | null
}

export type NotifyRecipient = {
  userId: string
  phone?: string | null
  name?: string | null
}

export type ChannelSendResult = { ok: boolean; error?: string }

export type ChannelAdapter = {
  channel: NotifyChannel
  send: (event: NotifyEvent, recipient: NotifyRecipient) => Promise<ChannelSendResult>
}

export type DispatchResult = {
  userId: string
  channel: NotifyChannel
  ok: boolean
  error?: string
}
