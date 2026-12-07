'use client'

import { useMemo, type ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { HostingProvider, MembershipManager, TenantSwitcher } from '@atlas/hosting'
import { createHostingAdapter } from '@/lib/adapters/hosting-client'

export function HostingShell({ children }: { children: ReactNode }) {
  const { update } = useSession()
  const adapter = useMemo(() => createHostingAdapter(update), [update])

  return (
    <HostingProvider adapter={adapter}>
      <div className="flex justify-end border-b px-6 py-3">
        <TenantSwitcher />
      </div>
      <div className="mx-auto w-full max-w-7xl px-6">
        <MembershipManager />
      </div>
      {children}
    </HostingProvider>
  )
}
