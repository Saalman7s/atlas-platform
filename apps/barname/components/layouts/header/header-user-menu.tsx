// Source: apps/etebar/components/layouts/header/header-user-menu.tsx
//
// تفاوت‌ها با مرجع: «پنل شخصی» (viewMode/actualRole + کوئری personnel-link) و بج
// سهامدار/پرسنل حذف شدند — مخصوص etebar. برچسب نقش‌ها نقش‌های همین اپ است (ت۸).
'use client'

import { ReactNode } from 'react'
import { signOut } from 'next-auth/react'
import { UserRound } from 'lucide-react'
import type { Role } from '@prisma/barname-client'
import { HeaderUserMenu as CoreHeaderUserMenu } from '@atlas/ui'
import { useCurrentUser } from '../hooks/use-current-user'

const ROLE_LABELS: Record<Role, string> = {
  SYSTEM_ADMIN: 'مدیر سامانه',
  HQ_EXPERT: 'کارشناس دفتر مرکزی',
  ISSUER: 'متصدی صدور',
  CITY_AGENT: 'نماینده شهر',
}

export function HeaderUserMenu({ trigger }: { trigger?: ReactNode }) {
  const { user } = useCurrentUser()
  const role = user?.role
  const roleLabel = role ? ROLE_LABELS[role] : null

  return (
    <CoreHeaderUserMenu
      user={{
        name: user?.name,
        subtitle: user?.phone ?? null,
        roleLabel,
      }}
      // این اپ نه صفحه‌ی پروفایل دارد و نه تنظیمات (ت۹) ⇒ هر دو آیتم رندر نمی‌شوند
      profileHref={null}
      settingsHref={null}
      avatar={
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <UserRound className="size-5 text-primary" />
        </span>
      }
      trigger={trigger}
      onSignOut={() => signOut({ callbackUrl: '/login' })}
    />
  )
}
