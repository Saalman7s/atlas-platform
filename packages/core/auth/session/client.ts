'use client'

// Client-only barrel. `contract.ts` is re-exported here too so a consumer that only
// imports `@atlas/auth/session/client` still has the shared constants/types in scope.
export * from './contract'
export * from './cookie'
export * from './session-area'
