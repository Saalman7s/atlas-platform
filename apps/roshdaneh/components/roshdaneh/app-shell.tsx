'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { signOut } from 'next-auth/react'
import { usePathname, useRouter } from 'next/navigation'
import { restricted } from '@/lib/governance/tabs'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bell, BookOpen, CalendarDays, Compass, CreditCard,
  MessageCircle, Search, Settings, ShieldCheck, Sparkles,
} from 'lucide-react'
import { branding } from '@/config/branding'
import { BottomNav } from './bottom-nav'
import { governanceLinks, useGovernanceNavigation } from './governance-navigation'

const navigation = [
  {
    title: 'جامعه',
    items: [
      { href: '/dashboard/explore', label: 'کاوش', Icon: Compass },
      { href: '/dashboard/search', label: 'جست‌وجو', Icon: Search },
      { href: '/dashboard/messages', label: 'پیام‌ها', Icon: MessageCircle },
    ],
  },
  {
    title: 'رشد و یادگیری',
    items: [
      { href: '/dashboard/roshdaneh', label: 'زیست‌بوم رشدانه', Icon: Sparkles },
      { href: '/dashboard/roshdaneh/search', label: 'جست‌وجوی یکپارچه', Icon: Search },
      { href: '/dashboard/roshdaneh/programs', label: 'ثبت‌نام‌ها و اردوها', Icon: CalendarDays },
      { href: '/dashboard/library', label: 'کتابخانه', Icon: BookOpen },
    ],
  },
  {
    title: 'برنامه‌ها و حساب',
    items: [
      { href: '/dashboard/payment', label: 'پرداخت‌ها', Icon: CreditCard },
      { href: '/dashboard/hosting', label: 'پنل‌های سازمانی', Icon: ShieldCheck },
      { href: '/dashboard/settings', label: 'تنظیمات', Icon: Settings },
    ],
  },
]

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function RoshdanehAppShell({ children, userId, name = 'حساب من' }: { children: React.ReactNode; userId: string; name?: string }) {
  const pathname = usePathname()
  const hosting = pathname.startsWith('/dashboard/hosting')
  const router = useRouter()
  const cache = useQueryClient()
  const [revision, setRevision] = useState(0)
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({})
  useEffect(() => {
    if (!userId || hosting || typeof EventSource === 'undefined') return
    const events = new EventSource('/api/governance/access-events')
    let previous = ''
    events.onmessage = ({ data }) => {
      if (previous && previous !== data) {
        setRevision(n => n + 1)
        void cache.resetQueries()
        router.refresh()
      }
      previous = data
    }
    return () => events.close()
  }, [cache, router, userId, hosting])
  const [unread, setUnread] = useState(0)
  const capabilities = useGovernanceNavigation(!hosting)
  const access = useQuery({
    queryKey: ['my-tabs', userId], staleTime: 0, gcTime: 0, retry: false, refetchInterval: 30000,
    refetchOnWindowFocus: 'always',
    queryFn: async ({ signal }) => {
      const res = await fetch('/api/governance/my-tabs', { signal, cache: 'no-store' })
      if (res.status === 401 || res.status === 403) return { denied: [], admin: false, blocked: true }
      if (!res.ok) throw new Error('بررسی دسترسی انجام نشد.')
      return res.json() as Promise<{ denied: string[]; admin: boolean; blocked?: boolean }>
    },
  })
  const denied = access.data?.denied ?? []
  const forbidden = pathname !== '/dashboard/access-denied' && (access.data?.blocked || restricted(pathname, denied))
  useEffect(() => {
    if (forbidden) {
      cache.clear()
      window.location.replace('/dashboard/access-denied')
    }
  }, [forbidden, cache])
  const dynamicLinks = governanceLinks.filter(({ capability }) => capabilities?.[capability])
  const allowedLinks = dynamicLinks.filter(item => !restricted(item.href, denied))
  const visible = navigation.map(group => ({ ...group, items: group.items.filter(item => !restricted(item.href, denied)) }))
    .filter(group => group.items.length)
  if (access.data?.admin) visible.unshift({ title: 'مدیریت', items: [{ href: '/dashboard/admin/users', label: 'مدیریت اپ', Icon: ShieldCheck }] })
  const groups = allowedLinks.length ? [...visible, { title: 'دسترسی‌های مجموعه', items: allowedLinks }] : visible
  const activeLink = groups.flatMap(({ items }) => items).filter(({ href }) => isActive(pathname, href))
    .sort((a, b) => b.href.length - a.href.length)[0]

  useEffect(() => {
    if (hosting) return
    const controller = new AbortController()
    let pending = false
    let refreshRequested = false
    const load = async () => {
      if (pending || controller.signal.aborted) return
      pending = true
      try {
        const res = await fetch('/api/notifications?summary=unread', { signal: controller.signal })
        if (!res.ok) return
        const data = await res.json()
        if (!controller.signal.aborted && typeof data?.unreadCount === 'number') setUnread(data.unreadCount)
      } catch {
        // The next poll retries transient errors.
      } finally {
        pending = false
        if (refreshRequested) {
          refreshRequested = false
          void load()
        }
      }
    }
    load()
    const timer = setInterval(load, 60_000)
    const onChange = () => {
      if (pending) refreshRequested = true
      else void load()
    }
    window.addEventListener('notifications:changed', onChange)
    return () => {
      controller.abort()
      clearInterval(timer)
      window.removeEventListener('notifications:changed', onChange)
    }
  }, [userId, hosting])

  // صفحه‌های میزبان پوستهٔ کامل خودشان را دارند؛ پوستهٔ رشدانه نباید دوباره دورشان بنشیند
  // (وگرنه دو منو و دو سرصفحه روی هم می‌افتد).
  if (forbidden) return null
  if (hosting) {
    return <div className="min-h-screen bg-muted/20 text-foreground" dir="rtl">{children}</div>
  }

  return (
    <div className="min-h-screen bg-muted/30 text-foreground" dir="rtl">
      <aside className="fixed inset-y-0 right-0 z-30 hidden w-72 flex-col border-l border-border bg-background lg:flex">
        <Link href="/dashboard" className="flex h-20 items-center gap-3 border-b border-border px-6">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <Sparkles className="size-6" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-lg font-black leading-6">{branding.name}</span>
            <span className="block text-xs text-muted-foreground">همراه رشد و یادگیری</span>
          </span>
        </Link>

        <nav aria-label="ناوبری اصلی رشدانه" className="flex-1 space-y-6 overflow-y-auto px-4 py-6">
          {groups.map((group) => (
            <section key={group.title} aria-label={group.title}>
              <button
                type="button"
                aria-expanded={expandedGroups[group.title] ?? true}
                onClick={() => setExpandedGroups(current => ({ ...current, [group.title]: !(current[group.title] ?? true) }))}
                className="mb-2 flex min-h-10 w-full items-center justify-between rounded-lg px-3 text-right text-xs font-bold tracking-wide text-muted-foreground hover:bg-muted"
              >
                <span>{group.title}</span><span aria-hidden="true">{(expandedGroups[group.title] ?? true) ? '⌃' : '⌄'}</span>
              </button>
              {(expandedGroups[group.title] ?? true) && <ul className="space-y-1">
                {group.items.map(({ href, label, Icon }) => {
                  const active = activeLink?.href === href
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                      >
                        <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>}
            </section>
          ))}
        </nav>

        <div className="border-t border-border p-4">
          <Link href="/dashboard/profile" className="mb-3 flex items-center gap-3 rounded-xl bg-muted/60 p-3 hover:bg-muted">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">{name.slice(0, 1)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{name}</span>
              <span className="block text-xs text-muted-foreground">پروفایل من</span>
            </span>
          </Link>
          <button type="button" onClick={() => signOut({ callbackUrl: '/login' })} className="w-full rounded-lg px-3 py-2 text-right text-xs text-muted-foreground hover:bg-muted hover:text-foreground">
            خروج از حساب
          </button>
        </div>
      </aside>

      <header className="fixed inset-x-0 top-0 z-20 flex h-16 items-center justify-between border-b border-border/80 bg-background/90 px-4 backdrop-blur lg:right-72 lg:px-8">
        <Link href="/dashboard" className="flex items-center gap-2 font-black lg:hidden">
          <Sparkles className="size-5 text-primary" aria-hidden="true" />
          <span>{branding.name}</span>
        </Link>
        <div className="hidden text-sm text-muted-foreground lg:block">
          رشدانه <span className="px-1 text-border">/</span> {activeLink?.label ?? 'پیشخوان'}
        </div>
        {!denied.includes('messages') && <Link href="/dashboard/messages" aria-label="پیام‌ها" className="relative flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground">
          <MessageCircle className="size-4" aria-hidden="true" />
          پیام‌ها
        </Link>}
        {!denied.includes('notifications') && <Link href="/dashboard/notifications" aria-label="اعلان‌ها" className="relative flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground">
          <Bell className="size-4" aria-hidden="true" />
          اعلان‌ها
          {unread > 0 && (
            <span className="absolute -left-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Link>}
      </header>

      <main className="min-h-screen pb-24 pt-16 lg:pb-8 lg:pr-72" role="main">
        <div key={revision} className="mx-auto w-full max-w-[1440px]">{children}</div>
      </main>
      <BottomNav governanceItems={allowedLinks} denied={denied} admin={access.data?.admin} />
    </div>
  )
}
