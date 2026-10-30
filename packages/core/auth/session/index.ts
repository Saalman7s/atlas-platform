// Server-safe barrel — no 'use client', safe to import from a Server Component (e.g.
// a layout's <head>). Client-only pieces (cookie helpers, the hook/component) live
// behind `@atlas/auth/session/client` instead — see `./client.ts`.
export * from './contract'
export * from './boot-script'
