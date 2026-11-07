/**
 * Delivery tick logic for user-sent messages in the session console chat.
 * Card SMO-M34/C.
 *
 * Tick states:
 *   'sending'   — HTTP request in flight (clock / spinner)
 *   'sent'      — HTTP accepted, delivery confirmation pending (1 tick)
 *   'delivered' — evidence='message_matched' OR transcript confirmed (2 ticks, primary)
 *   'queued'    — no_evidence_within_timeout + queued=true (1 tick + tooltip)
 *   'error'     — no_evidence_within_timeout + queued=false OR HTTP failure (error icon + tooltip)
 */

export type TickStatus = 'sending' | 'sent' | 'delivered' | 'queued' | 'error'

export interface DeliveryOutcome {
  delivered: boolean
  evidence: string | null
  queued?: boolean
}

/**
 * Map a session-console delivery outcome to a `TickStatus` for the sent
 * bubble. Pure function — no side effects, safe to call in a check script.
 *
 * Rules (card SMO-M34/C):
 * - evidence='message_matched' → 'delivered' (the CLI confirmed the text)
 * - evidence='state_working' (without message_matched) → 'sent'
 *   (session accepted; transcript poll will upgrade to 'delivered' later)
 * - no_evidence_within_timeout + queued=true → 'queued'
 * - no_evidence_within_timeout + queued=false/absent → 'error'
 * - fallback: any other delivered=true → 'sent'
 * - fallback: any other delivered=false → 'error'
 */
export function outcomeToTickStatus(outcome: DeliveryOutcome): TickStatus {
  if (outcome.evidence === 'message_matched') return 'delivered'
  // SMO-M35/B: 'queued_seen' — the manager's work-loop picked up the queued
  // message and is now processing it. Treat as delivered (two ticks).
  if (outcome.evidence === 'queued_seen') return 'delivered'
  if (outcome.delivered) return 'sent'
  if (outcome.evidence === 'no_evidence_within_timeout') {
    return outcome.queued ? 'queued' : 'error'
  }
  // Any other non-delivered outcome (e.g. reason-only errors from messenger)
  return 'error'
}
