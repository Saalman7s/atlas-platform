'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import {
  Compass,
  Search,
  Plus,
  Library,
  Sparkles,
  ShoppingBag,
  User,
  MoreHorizontal,
  CalendarDays,
  Users,
  Activity,
  ShieldCheck,
  CreditCard,
} from 'lucide-react'

const mainItems = [
  { href: '/dashboard/feed', label: 'کاوش', Icon: Compass },
  { href: '/dashboard/search', label: 'جست‌وجو', Icon: Search },
  { href: '/dashboard/compose/note', label: 'ثبت', Icon: Plus, compose: true },
  { href: '/dashboard/library', label: 'کتابخانه', Icon: Library },
  { href: '/dashboard/roshdaneh', label: 'رشدانه+', Icon: Sparkles },
]

const moreItems = [
  { href: '/dashboard/itekaf', label: 'ثبت‌نام اعتکاف', Icon: CalendarDays },
  { href: '/dashboard/roshdaneh/attendance', label: 'حضور و غیاب', Icon: Activity },
  { href: '/dashboard/clubs', label: 'باشگاه‌ها', Icon: Users },
  { href: '/dashboard/assessments', label: 'ارزیابی‌ها', Icon: ShieldCheck },
  { href: '/dashboard/payment', label: 'پرداخت‌ها', Icon: CreditCard },
  { href: '/dashboard/shop', label: 'فروشگاه', Icon: ShoppingBag },
  { href: '/dashboard/profile', label: 'پروفایل', Icon: User },
]

export function BottomNav() {
  const pathname = usePathname()
  const [moreOpen, setMoreOpen] = useState(false)

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`)

  return (
    <>
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="absolute bottom-20 left-3 right-3 max-h-[70vh] overflow-y-auto rounded-2xl bg-background p-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <ul className="space-y-1">
              {moreItems.map(({ href, label, Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${
                      isActive(href) ? 'bg-primary/10 text-primary' : ''
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <nav
        aria-label="ناوبری اصلی"
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-3 pt-2 shadow-lg backdrop-blur lg:hidden"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.5rem)' }}
      >
        <ul className="mx-auto flex max-w-lg items-center justify-around">
          {mainItems.map(({ href, label, Icon, compose }) => {
            const active = isActive(href)
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-xs transition-colors ${
                    active ? 'text-primary' : 'text-muted-foreground'
                  }`}
                >
                  {compose ? (
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Icon className="h-5 w-5" />
                    </span>
                  ) : (
                    <Icon aria-hidden="true" className="size-5" />
                  )}
                  <span>{label}</span>
                </Link>
              </li>
            )
          })}
          <li className="flex-1">
            <button
              onClick={() => setMoreOpen((o) => !o)}
              className={`flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-xl text-xs transition-colors ${
                moreItems.some((m) => isActive(m.href))
                  ? 'text-primary'
                  : 'text-muted-foreground'
              }`}
            >
              <MoreHorizontal aria-hidden="true" className="size-5" />
              <span>بیشتر</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  )
}
