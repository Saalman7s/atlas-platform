// Source: packages/core/ui/components/layouts/header-user-menu.tsx
// نسخه‌ی قبلی یک fork محلی بود: به‌جای UserAvatar یک دایره‌ی خالی با آیکون UserCircle
// می‌گذاشت و با `if (!mounted) return null` کل آواتار را بعد از hydration پرش می‌داد.
// `profileHref`/`settingsHref` عمداً null هستند — این اپ هنوز این دو صفحه را ندارد.
'use client'

import { signOut } from 'next-auth/react'
import { HeaderUserMenu as CoreHeaderUserMenu } from '@atlas/ui'
import { useCurrentUser } from '@/hooks/use-current-user'

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
  ORGANIZATION_ADMIN: 'مدیر سازمان',
  PERSONNEL: 'پرسنل',
}

export function HeaderUserMenu() {
  const { user } = useCurrentUser()

  return (
    <CoreHeaderUserMenu
      user={{
        name: user?.name,
        subtitle: user?.email,
        roleLabel: ROLE_LABELS[user?.role ?? ''] ?? user?.role,
      }}
      profileHref={null}
      settingsHref={null}
      onSignOut={() => signOut({ callbackUrl: '/login' })}
    />
  )
}
