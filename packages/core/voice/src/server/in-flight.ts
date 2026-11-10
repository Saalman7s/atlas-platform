// src/server/in-flight.ts — "one in-flight transcription per caller" cap. A
// plain in-memory `Set<string>`: a voice upload is a human pressing "send"
// once per process, not a load worth a DB row over. Callers key it by
// whatever identifies "one caller" for them (usually a user id).
const inFlight = new Set<string>()

export function tryAcquire(key: string): boolean {
  if (inFlight.has(key)) return false
  inFlight.add(key)
  return true
}

export function release(key: string): void {
  inFlight.delete(key)
}
