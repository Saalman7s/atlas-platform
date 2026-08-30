// Source: apps/mizban/components/layouts/dashboard-layout.tsx (ساده‌شده — بدون sidebar
// تاشو/accordion، چون فهرست صفحات بازار کوچک است؛ یک نوار بالای صفحه کافی است)
//
// فاز ۱۵ (۱۴۰۵/۰۶/۰۹): نوار دیگر «کوچک» نیست — ۱۸ صفحه شد و روی نمایشگر یک صندوق
// (۱۳۶۶ پیکسل) افقی سرریز می‌کرد، یعنی اپراتور برای رسیدن به «فروش» باید اسکرول
// می‌کرد. حالا کارهای روزمره مستقیم در نوارند و بقیه زیر منوی «بیشتر»، گروه‌بندی‌شده.
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'
import {
  Button,
  Container,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  KeenIcon,
} from '@atlas/ui'
import { sidebarMenu, type MenuItem } from '@/config/menu'
import { useStoreSettings } from '@/providers/store-settings-provider'
import { storeTitle } from '@/lib/store-settings'

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { data: session } = useSession()
  const role = (session?.user as { role?: string } | undefined)?.role ?? ''
  const { settings } = useStoreSettings()

  const isActive = (item: MenuItem) =>
    !!item.path && (pathname === item.path || pathname?.startsWith(`${item.path}/`))

  const visibleMenu = sidebarMenu.filter((item) => {
    if (item.roles && item.roles.length > 0 && !item.roles.includes(role)) return false
    if (item.feature === 'sponsor' && !settings.featureSponsor) return false
    if (item.feature === 'exhibition' && !settings.featureExhibition) return false
    return true
  })

  const primary = visibleMenu.filter((i) => i.primary)
  const rest = visibleMenu.filter((i) => !i.primary)

  // گروه‌ها به ترتیب اولین ظهورشان در config/menu.ts می‌آیند — ترتیب آن‌جا عمدی است
  const groups: Array<{ title: string; items: MenuItem[] }> = []
  for (const item of rest) {
    const title = item.group ?? 'سایر'
    const existing = groups.find((g) => g.title === title)
    if (existing) existing.items.push(item)
    else groups.push({ title, items: [item] })
  }

  const restHasActive = rest.some(isActive)

  return (
    <div className="flex min-h-full w-full flex-col">
      <header className="border-b border-border bg-card">
        <Container>
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <Link
                href="/pos"
                className="shrink-0 truncate text-lg font-bold text-primary"
                title={storeTitle(settings)}
              >
                {storeTitle(settings)}
              </Link>
              <nav className="flex items-center gap-1">
                {primary.map((item) => (
                  <Link
                    key={item.path ?? item.title}
                    href={item.path ?? '#'}
                    className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      isActive(item)
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    }`}
                  >
                    {item.icon && <KeenIcon icon={item.icon} className="size-4" />}
                    <span className="hidden sm:inline">{item.title}</span>
                  </Link>
                ))}

                {groups.length > 0 && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                          restHasActive
                            ? 'bg-primary/10 text-primary'
                            : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                        }`}
                      >
                        <KeenIcon icon="element-plus" className="size-4" />
                        بیشتر
                        <KeenIcon icon="down" className="size-3" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-60">
                      {groups.map((group, gi) => (
                        <div key={group.title}>
                          {gi > 0 && <DropdownMenuSeparator />}
                          <DropdownMenuLabel className="text-xs text-muted-foreground">
                            {group.title}
                          </DropdownMenuLabel>
                          {group.items.map((item) => (
                            <DropdownMenuItem key={item.path ?? item.title} asChild>
                              <Link
                                href={item.path ?? '#'}
                                className={isActive(item) ? 'text-primary' : undefined}
                              >
                                {item.icon && <KeenIcon icon={item.icon} className="size-4 me-2" />}
                                {item.title}
                              </Link>
                            </DropdownMenuItem>
                          ))}
                        </div>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <span className="hidden text-sm text-muted-foreground md:inline">
                {session?.user?.name}
              </span>
              <Button variant="outline" size="sm" onClick={() => signOut({ callbackUrl: '/login' })}>
                <KeenIcon icon="exit" className="me-1.5 size-4" />
                خروج
              </Button>
            </div>
          </div>
        </Container>
      </header>
      <main className="grow pb-10 pt-5">{children}</main>
    </div>
  )
}
