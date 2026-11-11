// Common types for chat-bot ("messenger") login integrations.
//
// Scope note (card 6, 1405/08/21): Bale shipped first — cheap/free and the
// user already has to be in Bale to receive the deep link. Rubika followed
// (card 11, fixes-0821): its own dedicated bot, `@AiOrgBot`.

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
 *
 * `TCursor` — the type of the `getUpdates` pagination cursor. Bale's is a
 * numeric Telegram-style `update_id` (the default, `number`, so existing
 * Bale call sites are unaffected). Rubika's `offset_id` is an opaque
 * **string** the server hands back (not derivable from the updates
 * themselves) — see `nextCursor` below. `MessengerCursor.offset` in Prisma
 * is `BigInt`; that column currently only fits Bale's numeric cursor —
 * flagged in card 11's report for whichever card wires up Rubika's polling
 * loop against the database.
 */
export interface MessengerBot<TCursor = number> {
  sendMessage(chatId: string, text: string): Promise<void>
  /** `offset`: cursor for the first update to return — see the platform's own getUpdates semantics. */
  getUpdates(offset?: TCursor): Promise<unknown[]>
  /**
   * Optional: platforms whose next polling cursor is **not** derivable from
   * the `updates` array itself (Rubika's `next_offset_id`, returned
   * alongside `updates` rather than inside any one of them) implement this
   * to expose it after a `getUpdates` call. Bale's cursor is just the last
   * update's `update_id` + 1, computable by the caller from `updates`
   * directly, so `BaleBot` does not need it.
   */
  nextCursor?(): TCursor | undefined
  /** `null` when `update` is not a `/start <payload>` message (or the payload fails `isValidPayload`). */
  parseStart(update: unknown): MessengerStartEvent | null
  /** Deep link the user opens in their messenger app to start a chat with `payload` attached. */
  deepLink(payload: string): string
}
