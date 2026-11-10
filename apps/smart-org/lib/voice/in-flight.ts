// lib/voice/in-flight.ts — moved into @atlas/voice/server (card SMO-M49 card
// 3); this is a re-export so existing `@/lib/voice/in-flight` imports keep
// working.
export { tryAcquire, release } from '@atlas/voice/server'
