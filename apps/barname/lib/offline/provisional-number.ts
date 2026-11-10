// Card 21 (BRB-M1) — a client-only, local counter for the provisional waybill number shown while
// an issued waybill sits in the offline queue (پیوست۱ §۴ — «موقت: <پیشوند>-<شمارنده>»).
//
// Deviation from that literal format, and why: the real branch prefix
// (`Branch.numberPrefix`, `lib/server/numbering.ts`) is deliberately never sent to the client —
// `app/dashboard/issue/page.tsx`'s own header comment states the boundary explicitly (ت۹:
// "متصدی فقط شهر خودش" is server-side-only) — so this card, which only owns submit-handler code
// and cannot touch that page, has no real prefix to show. A generic, obviously-provisional
// «موقت-N» local counter is used instead; the real number (`lib/server/numbering.ts`'s
// `${branch.numberPrefix}-${seq}`) is what the server assigns on replay, keyed by `clientUuid`
// (idempotent — see `lib/server/numbering.ts`'s `claimClientUuid`), so this local count never
// has to be reconciled with it.
const STORAGE_KEY = 'barname-offline-provisional-seq'

function nextSeq(): number {
  if (typeof localStorage === 'undefined') return 1
  const stored = Number(localStorage.getItem(STORAGE_KEY) ?? '0')
  const next = Number.isFinite(stored) ? stored + 1 : 1
  localStorage.setItem(STORAGE_KEY, String(next))
  return next
}

/** A fresh, human-distinguishable «موقت-N» for each queued waybill on this device — just enough
 * for an issuer to tell two queued entries apart before either gets a real number. */
export function nextProvisionalNumber(): string {
  return `موقت-${nextSeq()}`
}
