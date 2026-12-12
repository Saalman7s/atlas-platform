'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Building2, House, UserRoundCheck } from 'lucide-react'

const items = [
  { href: '/dashboard', label: 'خانه', Icon: House },
  { href: '/dashboard/members', label: 'اعضای سازمان', Icon: Building2 },
  { href: '/dashboard/registration', label: 'ثبت‌نام تکمیلی', Icon: UserRoundCheck },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="ناوبری اصلی"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-3 pt-2 shadow-lg backdrop-blur lg:hidden"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.5rem)' }}
    >
      <ul className="mx-auto flex max-w-lg items-center justify-around">
        {items.map(({ href, label, Icon }) => {
          const active = href === '/dashboard' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)

          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-xs transition-colors ${active ? 'text-primary' : 'text-muted-foreground'}`}
              >
                <Icon aria-hidden="true" className="size-5" />
                <span>{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
