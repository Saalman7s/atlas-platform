// Typed wrapper around `@atlas/auth`'s `currentUser` for barname.
//
// Core fix applied: `packages/core/auth/lib/current-user.ts` now uses `as unknown as`
// and accepts a generic `TRole extends string = AtlasRole`. This file injects barname's
// `Role` type and re-exports under the same name so all app imports remain unchanged.
import { currentUser as coreCurrentUser } from '@atlas/auth'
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
  return coreCurrentUser<Role>(authOptions) as Promise<BarnameUser | null>
}
