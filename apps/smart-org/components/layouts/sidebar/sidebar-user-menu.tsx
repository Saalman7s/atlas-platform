// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo4/components/sidebar-primary.tsx
// (the `<UserDropdownMenu trigger={<img … size-9 rounded-full border …/>} />`
// at the foot of the icon column). Layout 4 has no desktop header, so the user
// menu lives here — moved verbatim from the old demo1 `header/header.tsx`
// (SMO-M36/B), including its card-28 item «مدیریت دستگاه‌ها».
//
// Differences from upstream, all carried over from the header version:
//  1) `HeaderUserMenu` of `@atlas/ui` instead of the demo's
//     `UserDropdownMenu` (rule 0 — it is the shared copy of the same menu).
//  2) `profileHref`/`settingsHref` point at `/dashboard/account/**`, not at the
//     demo's `/dashboard/{profile,settings}` — that is where this app's account
//     section lives (fixes-0821 card 17). Until card 17 they were `null`,
//     because neither page existed and the defaults were two 404s.
//  2b) An extra «امنیت» item (card 15's page) sits next to the console item, so
//     the two pages a user reaches most often from this menu are one click away.
//  3) The role label comes from this app's `WorkspaceRole`, and a platform
//     admin (member of no workspace) gets a label of their own.
'use client'

import Link from 'next/link'
import { signOut } from 'next-auth/react'
import { DropdownMenuItem, HeaderUserMenu, KeenIcon } from '@atlas/ui'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useConsoleAccess } from '@/components/layouts/console-access-context'
import { SidebarNotifications } from './sidebar-notifications'

/** `WorkspaceRole` ی `packages/core/database/prisma/smart-org/schema.prisma` */
const ROLE_LABELS: Record<string, string> = {
  OWNER: 'مالک',
  ADMIN: 'مدیر محیط کاری',
  MANAGER: 'مدیر واحد',
  MEMBER: 'کارمند',
  VIEWER: 'فقط خواندن',
}

const PLATFORM_ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد پلتفرم',
  ADMIN: 'مدیر پلتفرم',
  SUPPORT: 'پشتیبانی پلتفرم',
}

export function SidebarUserMenu() {
  const { user } = useCurrentUser()
  // کارت ۶۶: دسترسی به کنسول از سرور (DB + scopeFor) — نقش در کلاینت حدس زده نمی‌شود.
  const showConsole = useConsoleAccess()

  const roleLabel = user?.isPlatformAdmin
    ? (PLATFORM_ROLE_LABELS[user?.platformRole ?? ''] ?? 'مدیر پلتفرم')
    : (ROLE_LABELS[user?.role ?? ''] ?? user?.role ?? null)

  return (
    // TODO: HeaderOrganizationSwitcher — سوییچ محیط کاری وقتی کاربر چند
    // Membership داشت؛ lib/auth.ts فعلاً فقط اولین عضویت را در سشن می‌گذارد (take: 1).
    // SMO-M36/F: زنگ اعلان بالای آواتار (demo6 `sidebar-footer.tsx`).
    <>
    <SidebarNotifications className="size-9 hover:bg-background hover:[&_i]:text-primary" />
    <HeaderUserMenu
      user={{
        name: user?.name,
        subtitle: user?.mobile,
        roleLabel,
      }}
      profileHref="/dashboard/account/profile"
      settingsHref="/dashboard/account/settings"
      onSignOut={() => signOut({ callbackUrl: '/login' })}
      extraMenuItems={
        <>
          {/* fixes-0821 کارت ۱۷: «امنیت» صفحه‌ی کارت ۱۵ است
              (`/dashboard/account/security`). */}
          <DropdownMenuItem asChild>
            <Link href="/dashboard/account/security" className="flex items-center gap-2">
              <KeenIcon icon="shield-tick" className="size-4" />
              امنیت
            </Link>
          </DropdownMenuItem>
          {showConsole ? (
            <DropdownMenuItem asChild>
              <Link href="/dashboard/console" className="flex items-center gap-2">
                <KeenIcon icon="technology-4" className="size-4" />
                مدیریت دستگاه‌ها
              </Link>
            </DropdownMenuItem>
          ) : null}
        </>
      }
    />
    </>
  )
}
