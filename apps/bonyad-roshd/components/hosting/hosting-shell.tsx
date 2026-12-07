'use client'

import { useMemo, type ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ClipboardCheck, House, Users } from 'lucide-react'
import { HostingProvider, TenantSwitcher } from '@atlas/hosting'
import { createHostingAdapter } from '@/lib/adapters/hosting-client'
import { BottomNav } from './bottom-nav'

export function HostingShell({ children }: { children: ReactNode }) {
  const { data: session, update } = useSession()
  const pathname = usePathname()
  const adapter = useMemo(() => createHostingAdapter(update), [update])
  const isManager = session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN'
  const links = [
    { href: '/dashboard', label: 'خانه', Icon: House },
    { href: '/dashboard/registration', label: 'ثبت‌نام تکمیلی', Icon: ClipboardCheck },
    ...(isManager ? [
      { href: '/dashboard/members', label: 'اعضای سازمان', Icon: Users },
      { href: '/dashboard/registration/review', label: 'بررسی درخواست‌ها', Icon: ClipboardCheck },
    ] : []),
  ]

  return (
    <HostingProvider adapter={adapter}>
      <header className="flex flex-wrap items-center justify-between gap-5 border-b px-4 py-3 sm:px-6">
        <nav aria-label="ناوبری مدیریت" className="hidden items-center gap-1 lg:flex">
          {links.map(({ href, label, Icon }) => {
            const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(`${href}/`))
            return (
              <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${active ? 'bg-primary/10 font-medium text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                <Icon aria-hidden="true" className="size-4" />
                {label}
              </Link>
            )
          })}
        </nav>
        <TenantSwitcher />
      </header>
      <div className="pb-24 lg:pb-0">{children}</div>
      <BottomNav />
    </HostingProvider>
  )
}
