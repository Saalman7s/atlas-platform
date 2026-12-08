'use client'

import { useSession } from 'next-auth/react'

export function useCurrentUser() {
  const { data: session, status } = useSession()
  const user = session?.user
    ? {
        ...session.user,
        role: session.user.role === 'SUPER_ADMIN' ? 'SUPERADMIN' : session.user.role,
        tenantId: (session.user as typeof session.user & { organizationId?: string }).organizationId,
        modules: (session.user as typeof session.user & { modules?: string[] }).modules ?? [],
        username: session.user.phone ?? session.user.email ?? '',
      }
    : undefined
  return { user, isLoading: status === 'loading', isAuthenticated: status === 'authenticated' }
}
