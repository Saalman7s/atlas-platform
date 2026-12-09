import type { ReactNode } from 'react'
import { HostingShell } from '@/bonyad/components/hosting/hosting-shell'

export default function HostingLayout({ children }: { children: ReactNode }) {
  return <HostingShell>{children}</HostingShell>
}
