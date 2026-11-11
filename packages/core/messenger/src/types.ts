// Common types for chat-bot ("messenger") login integrations.
//
// Scope note (card 6, 1405/08/21): only Bale ships now — cheap/free and the
// user already has to be in Bale to receive the deep link. Rubika is a
// placeholder type for later customer-facing rollout; createMessengerBot
// rejects it explicitly instead of silently doing nothing.

export type MessengerPlatform = 'BALE' | 'RUBIKA'

/** Result of successfully parsing a `/start <payload>` message from a user. */
export interface MessengerStartEvent {
  /** Chat id to reply to (the private chat the `/start` came from). */
  chatId: string
  /** The deep-link payload the user's client sent back, e.g. a login-code id. */
  payload: string
  /** Sender identity, when the platform's update includes one. */
  from?: {
    id: number
    username?: string
  }
}

/**
 * Minimal surface every chat-bot platform must provide to be usable for
 * delivering a login code: send a message, poll for updates, recognise a
 * `/start` deep-link event in an update, and build the deep link itself.
 */
export interface MessengerBot {
  sendMessage(chatId: string, text: string): Promise<void>
  /** `offset`: id of the first update to return — see the platform's own getUpdates semantics (destructive ack). */
  getUpdates(offset?: number): Promise<unknown[]>
  /** `null` when `update` is not a `/start <payload>` message (or the payload fails `isValidPayload`). */
  parseStart(update: unknown): MessengerStartEvent | null
  /** Deep link the user opens in their messenger app to start a chat with `payload` attached. */
  deepLink(payload: string): string
}
