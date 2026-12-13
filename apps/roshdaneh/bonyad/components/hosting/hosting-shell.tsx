'use client'

import { useEffect, useMemo, type ReactNode } from 'react'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Badge, Container, Footer, HeaderBreadcrumb, HeaderUserMenu, Sidebar,
  Sheet, SheetBody, SheetContent, SheetHeader, SheetTrigger, Button, KeenIcon,
} from '@atlas/ui'
import { HostingProvider, TenantSwitcher, useHosting } from '@atlas/hosting'
import { useReauthRequest } from '@/app/reauth-provider'
import { createHostingAdapter } from '@/bonyad/lib/adapters/hosting-client'
import { BottomNav } from './bottom-nav'
import { Menu } from 'lucide-react'
import { useState } from 'react'
import { useActiveEvent } from '@/bonyad/hooks/use-events'

type HostingNavItem = { label: string; href: string; icon: string; roles?: string[]; modules?: string[] }
type HostingNavGroup = { label: string; items: HostingNavItem[]; roles?: string[]; modules?: string[] }

const groups: HostingNavGroup[] = [
  { label: 'پیشخوان', items: [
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
    { label: 'تنظیمات', href: '/dashboard/hosting/settings', icon: 'setting-2', roles: ['ADMIN', 'SUPER_ADMIN'] },
  ] },
  { label: 'سامانه', roles: ['SUPER_ADMIN'], items: [
    { label: 'مجموعه‌ها', href: '/dashboard/hosting/tenants', icon: 'office-bag', roles: ['SUPER_ADMIN'] },
  ] },
]

const routeTitles = groups.flatMap((group) => group.items).map(({ label, href }) => ({ label, href: href.split('?')[0] }))

function HostingNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { data } = useSession()
  const { memberships, canManageMemberships, loading } = useHosting()
  const ownMembership = memberships.find((membership) => membership.userId === data?.user?.id)
  const isPlatformAdmin = data?.user?.actualRole === 'SUPER_ADMIN' || data?.user?.role === 'SUPER_ADMIN'
  const role = isPlatformAdmin
    ? 'SUPER_ADMIN'
    : canManageMemberships
      ? (ownMembership?.role === 'platform-admin' ? 'SUPER_ADMIN' : 'ADMIN')
      : 'OPERATOR'
  const modules = ownMembership?.modules ?? []
  const isAdmin = canManageMemberships
  const canSee = (item: HostingNavItem) => {
    if (item.roles?.includes(role)) return true
    if (item.modules?.length && (isAdmin || item.modules.some((module) => modules.includes(module)))) return true
    return !item.roles?.length && !item.modules?.length
  }
  const visibleGroups = groups.map((group) => ({ ...group, items: group.items.filter(canSee) }))

  return (
    <nav aria-label="منوی میزبان" className="space-y-5 px-4 py-5">
      {loading && <p role="status" className="px-2 text-xs text-muted-foreground">در حال دریافت دسترسی‌ها…</p>}
      {visibleGroups.filter((group) => group.items.length > 0 && (!group.roles || group.roles.includes(role) || (group.modules && (isAdmin || group.modules.some((module) => modules.includes(module)))))).map((group) => (
        <section key={group.label}>
          <h2 className="mb-2 px-2 text-xs font-semibold text-muted-foreground">{group.label}</h2>
          <ul className="space-y-1">
            {group.items.map((item) => {
              const active = pathname === item.href.split('?')[0] || (item.href.endsWith('/overview') && pathname === '/dashboard/hosting')
              return <li key={item.href}>
                <Link onClick={onNavigate} href={item.href} aria-current={active ? 'page' : undefined} className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${active ? 'bg-primary/10 font-medium text-primary' : 'text-foreground hover:bg-muted'}`}>
                  <KeenIcon icon={item.icon} aria-hidden="true" className="w-5 text-center text-base" />{item.label}
                </Link>
              </li>
            })}
          </ul>
        </section>
      ))}
    </nav>
  )
}

function HostingModuleLayout({ children, adapter }: { children: ReactNode; adapter: ReturnType<typeof createHostingAdapter> }) {
  const pathname = usePathname()
  const { data } = useSession()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const title = routeTitles.find((route) => route.href === pathname)?.label ?? 'داشبورد'
  const { data: activeEventResult, isLoading: activeEventLoading } = useActiveEvent()
  const activeEvent = activeEventResult?.data as { id: string; name: string } | null | undefined

  useEffect(() => {
    document.body.classList.toggle('sidebar-collapse', sidebarCollapsed)
    return () => document.body.classList.remove('sidebar-collapse')
  }, [sidebarCollapsed])

  return (
    <HostingProvider adapter={adapter}>
      <div className="min-h-[calc(100vh-3.5rem)] bg-muted/20 lg:flex">
        <aside className="hidden w-64 shrink-0 border-e bg-background lg:block">
          <Sidebar
            logo={<Link href="/dashboard/hosting/overview" className="flex items-center gap-2 py-5 font-bold text-foreground"><span className="text-lg">میزبان</span><Badge variant="outline">بنیاد رشد</Badge></Link>}
            isCollapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((collapsed) => !collapsed)}
          >
            <HostingNavigation />
          </Sidebar>
        </aside>
        <div className="flex min-w-0 grow flex-col">
          <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
            <Container className="flex min-h-16 items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="lg:hidden">
                  <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                    <SheetTrigger asChild><Button variant="ghost" mode="icon" aria-label="باز کردن منوی میزبان"><Menu className="size-5" /></Button></SheetTrigger>
                    <SheetContent side="right" className="w-[min(20rem,85vw)] p-0">
                      <SheetHeader className="border-b px-5 py-4 text-start font-bold">میزبان</SheetHeader>
                      <SheetBody className="p-0"><HostingNavigation onNavigate={() => setMobileMenuOpen(false)} /></SheetBody>
                    </SheetContent>
                  </Sheet>
                </div>
                <div className="hidden lg:block"><HeaderBreadcrumb items={[{ title: 'میزبان' }, { title }]} /></div>
                <Link href="/dashboard/hosting/overview" className="font-bold lg:hidden">میزبان</Link>
                <span className="text-sm font-medium lg:hidden">/ {title}</span>
              </div>
              <div className="flex items-center gap-3">
                <TenantSwitcher />
                {!activeEventLoading && <Link href="/dashboard/hosting/events"><Badge variant={activeEvent ? 'success' : 'outline'} className="hidden sm:inline-flex">{activeEvent ? `دورهٔ فعال: ${activeEvent.name}` : 'بدون دورهٔ فعال'}</Badge></Link>}
                <HeaderUserMenu user={{ name: data?.user?.name, subtitle: data?.user?.phone ?? '', roleLabel: data?.user?.role }} onSignOut={() => signOut({ callbackUrl: '/login' })} profileHref={null} settingsHref={null} />
              </div>
            </Container>
          </header>
          <main className="grow py-5" role="main">{children}</main>
          <Footer copyrightText="سامانه میزبان — مدیریت اسکان و میزبانی" nav={<><Link href="/dashboard/hosting/overview" className="hover:text-primary">داشبورد میزبان</Link><Link href="/dashboard" className="hover:text-primary">بنیاد رشد</Link></>} />
        </div>
      </div>
    </HostingProvider>
  )
}

export function HostingShell({ children }: { children: ReactNode }) {
  const { update } = useSession()
  const privilegedRequest = useReauthRequest()
  const pathname = usePathname()
  const router = useRouter()
  const adapter = useMemo(() => createHostingAdapter(async (selection) => {
    await update(selection)
    router.refresh()
  }, privilegedRequest), [update, router, privilegedRequest])
  if (pathname.startsWith('/dashboard/hosting')) return <HostingModuleLayout adapter={adapter}>{children}</HostingModuleLayout>

  return <HostingProvider adapter={adapter}><header className="flex flex-wrap items-center justify-between gap-5 border-b px-4 py-3 sm:px-6"><nav aria-label="ناوبری مدیریت" className="hidden items-center gap-1 lg:flex"><Link href="/dashboard" className="rounded-md px-3 py-2 text-sm">اکسپلور</Link><Link href="/dashboard/profile" className="rounded-md px-3 py-2 text-sm">پروفایل</Link><Link href="/dashboard/assessments" className="rounded-md px-3 py-2 text-sm">ارزیابی</Link><Link href="/dashboard/hosting/overview" className="rounded-md px-3 py-2 text-sm">ماژول میزبان</Link><Link href="/dashboard/registration" className="rounded-md px-3 py-2 text-sm">ثبت‌نام تکمیلی</Link><Link href="/dashboard/itekaf" className="rounded-md px-3 py-2 text-sm">اعتکاف</Link><Link href="/dashboard/itekaf/manage" className="rounded-md px-3 py-2 text-sm">پنل اعتکاف</Link><Link href="/dashboard/clubs" className="rounded-md px-3 py-2 text-sm">باشگاه‌ها</Link></nav><TenantSwitcher /></header><div className="pb-24 lg:pb-0">{children}</div><BottomNav /></HostingProvider>
}
