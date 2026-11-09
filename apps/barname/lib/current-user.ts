// Typed wrapper around `@atlas/auth`'s `currentUser` for barname.
//
// WHY: `packages/core/auth/lib/current-user.ts:10` casts `session!.user` as `{ role: AtlasRole }`.
// Barname's module augmentation (lib/auth.ts) sets `role: Role` (barname-specific roles like
// 'CITY_AGENT' that are absent from `AtlasRole`). The two union types share no members, so
// TypeScript raises TS2352. The fix the TypeScript error message itself suggests is
// `as unknown as T` — which requires editing the core file. Reported: core needs
// `session!.user as unknown as { ... }` in `packages/core/auth/lib/current-user.ts:10`.
//
// In the meantime, this wrapper obtains the session directly via `getServerSession`, casts
// via `unknown`, and returns a barname-correctly-typed user. All barname server components and
// helpers that need the current user should import from `@/lib/current-user`, not `@atlas/auth`.
import { getServerSession } from 'next-auth/next'
import type { AuthOptions } from 'next-auth'
import type { Role } from '@prisma/barname-client'

export interface BarnameUser {
  id: string
  name: string
  email: string
  phone?: string
  role: Role
  organizationId?: string
  lastLoginAt?: string
}

/**
 * Retrieves the current barname user from the session.
 * Returns `null` when unauthenticated (no session, or session has no user id).
 */
export async function currentUser(authOptions: AuthOptions): Promise<BarnameUser | null> {
  const session = await getServerSession(authOptions)
  const id = (session?.user as { id?: string } | undefined)?.id
  if (!id) return null
  return session!.user as unknown as BarnameUser
}
