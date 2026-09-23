// Source: packages/core/ui/components/layouts/header-user-menu.tsx
// همتای پرسنلیِ HeaderUserMenu — نشست پرسنل کوکی‌محور است (next-auth نیست)، پس
// خروج فقط کوکی را پاک می‌کند. پرتال صفحه‌ی پروفایل/تنظیمات ندارد → هر دو null.
'use client'

import { useRouter } from 'next/navigation'
import { HeaderUserMenu as CoreHeaderUserMenu } from '@atlas/ui'
import { usePersonnelSession } from '@/hooks/use-personnel-session'

export function PortalUserMenu() {
  const router = useRouter()
  const { personnel, isLoading } = usePersonnelSession()

  const handleLogout = () => {
    document.cookie = 'personnel_token=; path=/; max-age=0'
    router.push('/login')
  }

  return (
    <CoreHeaderUserMenu
      user={{
        name: isLoading
          ? 'در حال بارگذاری...'
          : `${personnel?.firstName ?? ''} ${personnel?.lastName ?? ''}`.trim(),
        subtitle: personnel ? `کد ملی: ${personnel.nationalCode}` : '',
        roleLabel: personnel?.personnelCode,
      }}
      profileHref={null}
      settingsHref={null}
      onSignOut={handleLogout}
    />
  )
}
