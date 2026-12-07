// Source: apps/mizban/components/layouts + apps/mizban/components/layouts/sidebar (پوستهٔ میزبان)
'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu } from 'lucide-react'
import {
  Badge, Container, Footer, HeaderBreadcrumb, HeaderUserMenu, Sidebar as CoreSidebar,
  Sheet, SheetBody, SheetContent, SheetHeader, SheetTrigger, Button, KeenIcon,
} from '@atlas/ui'
import { HostingProvider, TenantSwitcher } from '@atlas/hosting'
import { createHostingAdapter } from '@/lib/adapters/hosting-client'
import { useActiveEvent } from '@/hooks/use-events'
import { useSidebar } from '@/hooks/use-sidebar'
import { useBodyClass } from '@/hooks/use-body-class'
import { branding } from '@/config/branding'

type HostingNavItem = { label: string; href: string; icon: string; roles?: string[]; modules?: string[] }
type HostingNavGroup = { label: string; items: HostingNavItem[]; roles?: string[]; modules?: string[] }

const groups: HostingNavGroup[] = [
  { label: 'رشدانه+', items: [
    { label: 'نمای کلی رشدانه+', href: '/dashboard/growth/overview', icon: 'home-2' },
    { label: 'مسیرهای رشد', href: '/dashboard/growth/tracks', icon: 'chart-line' },
    { label: 'باشگاه‌ها', href: '/dashboard/growth/clubs', icon: 'people' },
    { label: 'جامعهٔ رشدانه', href: '/dashboard/growth/community', icon: 'user-square' },
  ] },
  { label: 'پیشخوان میزبان', items: [
    { label: 'داشبورد', href: '/dashboard/hosting/overview', icon: 'home-2' },
    { label: 'میهمانان', href: '/dashboard/hosting/guests', icon: 'people' },
    { label: 'وسایل نقلیه', href: '/dashboard/hosting/vehicles', icon: 'car' },
    { label: 'خادمان', href: '/dashboard/hosting/khadems', icon: 'people', roles: ['ADMIN', 'SUPER_ADMIN'] },
  ] },
  { label: 'عملیات', modules: ['RECEPTION', 'GATE', 'DEPOSIT'], items: [
    { label: 'پذیرش', href: '/dashboard/hosting/reception', icon: 'user-tick', modules: ['RECEPTION'] },
    { label: 'تردد', href: '/dashboard/hosting/gate', icon: 'entrance-left', modules: ['GATE'] },
    { label: 'امانات', href: '/dashboard/hosting/deposits', icon: 'safe-home', modules: ['DEPOSIT'] },
  ] },
  { label: 'مدیریت', roles: ['ADMIN', 'SUPER_ADMIN'], items: [
    { label: 'دوره‌ها', href: '/dashboard/hosting/events', icon: 'calendar', roles: ['ADMIN', 'SUPER_ADMIN'] },
    { label: 'میهمانان همهٔ دوره‌ها', href: '/dashboard/hosting/guests?eventId=all', icon: 'people', roles: ['ADMIN', 'SUPER_ADMIN'] },
    { label: 'گزارش دوره‌ها', href: '/dashboard/hosting/reports', icon: 'chart-line', roles: ['ADMIN', 'SUPER_ADMIN'] },
    { label: 'نظرسنجی', href: '/dashboard/hosting/survey', icon: 'message-question', roles: ['ADMIN', 'SUPER_ADMIN'] },
    { label: 'بخش‌های خادمان', href: '/dashboard/hosting/khadem-departments', icon: 'category', roles: ['ADMIN', 'SUPER_ADMIN'] },
    { label: 'کاربران', href: '/dashboard/hosting/users', icon: 'user-square', roles: ['ADMIN', 'SUPER_ADMIN'] },
    { label: 'اعضای سازمان', href: '/dashboard/members', icon: 'profile-circle', roles: ['ADMIN', 'SUPER_ADMIN'] },
    { label: 'تنظیمات', href: '/dashboard/hosting/settings', icon: 'setting-2', roles: ['ADMIN', 'SUPER_ADMIN'] },
  ] },
  { label: 'سامانه', roles: ['SUPER_ADMIN'], items: [
    { label: 'مجموعه‌ها', href: '/dashboard/hosting/tenants', icon: 'office-bag', roles: ['SUPER_ADMIN'] },
  ] },
]

const flatItems = groups.flatMap((group) => group.items.map((item) => ({ ...item, group: group.label })))

function isActiveHref(pathname: string, href: string) {
  const base = href.split('?')[0]
  return pathname === base || pathname.startsWith(`${base}/`)
}

function HostingNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { data } = useSession()
  const role = data?.user?.role ?? ''
  const modules = (data?.user as { modules?: string[] } | undefined)?.modules ?? []
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN'
  const canSee = (item: HostingNavItem) => {
    if (item.roles?.includes(role)) return true
    if (item.modules?.some((module) => modules.includes(module))) return true
    return !item.roles?.length && !item.modules?.length
  }
  const visibleGroups = groups
    .map((group) => ({ ...group, items: group.items.filter(canSee) }))
    .filter((group) => group.items.length > 0 && (!group.roles || group.roles.includes(role) || (group.modules && (isAdmin || group.modules.some((module) => modules.includes(module))))))

  return (
    <nav aria-label="منوی رشدانه" className="kt-scrollable-y-hover flex grow shrink-0 px-5 py-5 lg:max-h-[calc(100vh-5.5rem)]">
      <div className="space-y-5">
        {visibleGroups.map((group) => (
          <section key={group.label}>
            <h2 className="mb-2 text-2xs font-medium uppercase text-muted-foreground/70">{group.label}</h2>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActiveHref(pathname, item.href)
                return (
                  <li key={item.href}>
                    <Link
                      onClick={onNavigate}
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={`flex h-8 items-center gap-2 rounded-md px-2 text-sm font-medium transition-colors ${active ? 'bg-muted text-primary' : 'text-accent-foreground hover:text-primary'}`}
                    >
                      <KeenIcon icon={item.icon} aria-hidden="true" className="w-5 shrink-0 text-center text-base" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  )
}

function ActiveEventBadge() {
  const { data, isLoading } = useActiveEvent()
  const event = data?.data as { id: string; name: string } | null | undefined
  if (isLoading) return null
  return (
    <Link href="/dashboard/hosting/events">
      <Badge variant={event ? 'success' : 'outline'} className="hidden sm:inline-flex">
        {event ? `دورهٔ فعال: ${event.name}` : 'بدون دورهٔ فعال'}
      </Badge>
    </Link>
  )
}

function HostingModuleLayout({ children, adapter }: { children: ReactNode; adapter: ReturnType<typeof createHostingAdapter> }) {
  const pathname = usePathname()
  const { data } = useSession()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { isCollapsed, toggleCollapse } = useSidebar()
  useBodyClass('demo1 sidebar-fixed header-fixed')
  useBodyClass(isCollapsed ? 'sidebar-collapse' : '')

  useEffect(() => {
    const timer = setTimeout(() => document.body.classList.add('layout-initialized'), 300)
    return () => {
      clearTimeout(timer)
      document.body.classList.remove('layout-initialized')
    }
  }, [])

  const current = flatItems.find((item) => isActiveHref(pathname, item.href))
  const title = current?.label ?? 'داشبورد'
  const crumbs = current ? [{ title: current.group }, { title }] : [{ title: 'داشبورد' }]

  return (
    <HostingProvider adapter={adapter}>
      <CoreSidebar
        logo={
          <Link href="/dashboard/growth/overview" className="default-logo flex items-center gap-2 py-5">
            <span className="text-lg font-bold text-foreground">{branding.shortName}</span>
            <Badge variant="outline" className="text-2xs">پلاس</Badge>
          </Link>
        }
        isCollapsed={isCollapsed}
        onToggleCollapse={toggleCollapse}
      >
        <HostingNavigation />
      </CoreSidebar>

      <div className="wrapper flex grow flex-col">
        <header className="header fixed top-0 z-10 start-0 flex items-stretch shrink-0 border-b border-border bg-background end-0">
          <Container className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 lg:hidden">
              <Link href="/dashboard/growth/overview" className="shrink-0 font-bold text-foreground">{branding.shortName}</Link>
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" mode="icon" aria-label="باز کردن منوی رشدانه">
                    <Menu className="text-muted-foreground/70" />
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-[275px] gap-0 p-0" side="right" close={false}>
                  <SheetHeader className="space-y-0 p-0" />
                  <SheetBody className="overflow-y-auto p-0">
                    <HostingNavigation onNavigate={() => setMobileMenuOpen(false)} />
                  </SheetBody>
                </SheetContent>
              </Sheet>
            </div>

            <div className="hidden items-center lg:flex">
              <HeaderBreadcrumb items={crumbs} />
            </div>

            <div className="ms-auto flex items-center gap-3">
              <div className="hidden md:block"><TenantSwitcher /></div>
              <ActiveEventBadge />
              <HeaderUserMenu
                user={{ name: data?.user?.name, subtitle: data?.user?.phone ?? '', roleLabel: data?.user?.role === 'SUPER_ADMIN' ? 'مدیر ارشد' : data?.user?.role === 'ADMIN' ? 'مدیر' : 'کارشناس' }}
                onSignOut={() => signOut({ callbackUrl: '/login' })}
                profileHref={null}
                settingsHref={null}
              />
            </div>
          </Container>
        </header>

        <main className="grow pt-5" role="main">{children}</main>

        <Footer
          copyrightText={`${branding.name} — ${branding.tagline}`}
          nav={<>
            <Link href="/dashboard/growth" className="hover:text-primary">رشدانه+</Link>
            <Link href="/dashboard/hosting/overview" className="hover:text-primary">میزبان</Link>
            <Link href="/dashboard/members" className="hover:text-primary">اعضای سازمان</Link>
          </>}
        />
      </div>
    </HostingProvider>
  )
}

export function HostingShell({ children }: { children: ReactNode }) {
  const { update } = useSession()
  const pathname = usePathname()
  // Adapter identity stays stable across navigation so the hosting context cache survives
  // route changes; the members page is the only one that needs the memberships list.
  const adapter = useMemo(() => createHostingAdapter(update, { skipMemberships: true }), [update])
  const membersAdapter = useMemo(() => createHostingAdapter(update, { skipMemberships: false }), [update])
  const activeAdapter = pathname === '/dashboard/members' ? membersAdapter : adapter

  return <HostingModuleLayout adapter={activeAdapter}>{children}</HostingModuleLayout>
}
