// Source: apps/mizban/components/layouts/dashboard-layout.tsx (ساده‌شده — بدون sidebar
// تاشو/accordion، چون فهرست صفحات بازار کوچک است؛ یک نوار بالای صفحه کافی است)
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { sidebarMenu } from '@/config/menu'

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { data: session } = useSession()
  const role = (session?.user as { role?: string } | undefined)?.role ?? ''

  const visibleMenu = sidebarMenu.filter((item) => {
    if (!item.roles || item.roles.length === 0) return true
    return item.roles.includes(role)
  })

  return (
    <div className="flex min-h-full w-full flex-col">
      <header className="border-b border-border bg-card">
        <Container>
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-6 overflow-x-auto">
              <span className="shrink-0 text-lg font-bold text-primary">بازار</span>
              <nav className="flex items-center gap-1">
                {visibleMenu.map((item) => {
                  const active =
                    !!item.path && (pathname === item.path || pathname?.startsWith(`${item.path}/`))
                  return (
                    <Link
                      key={item.path ?? item.title}
                      href={item.path ?? '#'}
                      className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                      }`}
                    >
                      {item.icon && <KeenIcon icon={item.icon} className="size-4" />}
                      {item.title}
                    </Link>
                  )
                })}
              </nav>
            </div>
            <Button variant="outline" size="sm" onClick={() => signOut({ callbackUrl: '/login' })}>
              <KeenIcon icon="exit" className="me-1.5 size-4" />
              خروج
            </Button>
          </div>
        </Container>
      </header>
      <main className="grow pb-10 pt-5">{children}</main>
    </div>
  )
}
