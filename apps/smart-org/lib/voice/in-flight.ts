// lib/voice/in-flight.ts — card's "one in-flight [transcription] per user"
// cap. A plain in-memory `Set<userId>`: this app already keeps per-process
// state for things on this scale (session-console's own busy flag is the
// same shape, one process over), and a voice upload is a human pressing
// "send" once, not a load worth a DB row over.
const inFlight = new Set<string>()

export function tryAcquire(userId: string): boolean {
  if (inFlight.has(userId)) return false
  inFlight.add(userId)
  return true
}

export function release(userId: string): void {
  inFlight.delete(userId)
}
