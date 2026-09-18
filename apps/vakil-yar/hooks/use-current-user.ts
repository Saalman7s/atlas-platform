// Source: apps/etebar/hooks/use-current-user.ts
'use client'

import { useSession } from 'next-auth/react'

export function useCurrentUser() {
  const { data: session, status } = useSession()
  return {
    user: session?.user,
    isLoading: status === 'loading',
    isAuthenticated: status === 'authenticated',
  }
}

/** چک همگام یک قابلیت روی کلاینت — از session.user.capabilities (lib/auth.ts پرش می‌کند). */
export function useHasCapability(capability: string): boolean {
  const { user } = useCurrentUser()
  return !!user?.capabilities?.includes(capability)
}
