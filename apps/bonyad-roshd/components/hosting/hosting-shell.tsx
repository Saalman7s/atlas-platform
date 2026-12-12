'use client'

import { useMemo, type ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { HostingProvider, TenantSwitcher } from '@atlas/hosting'
import { createHostingAdapter } from '@/lib/adapters/hosting-client'
import { BottomNav } from './bottom-nav'

export function HostingShell({ children }: { children: ReactNode }) {
  const { update } = useSession()
  const adapter = useMemo(() => createHostingAdapter(update), [update])

  return (
    <HostingProvider adapter={adapter}>
      <div className="flex justify-end border-b px-6 py-3">
        <TenantSwitcher />
      </div>
      <div className="pb-24 lg:pb-0">{children}</div>
      <BottomNav />
    </HostingProvider>
  )
}
