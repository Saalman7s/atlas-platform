'use client'

import { ReactNode } from 'react'
import { signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { UserRound, UserRoundCog } from 'lucide-react'
import {
  HeaderUserMenu as CoreHeaderUserMenu,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@atlas/ui'
import { useCurrentUser } from '@/hooks/use-current-user'

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
  SUPPLIER: 'فروشگاه',
  ORGANIZATION_ADMIN: 'مدیر سازمان',
  PERSONNEL: 'پرسنل',
}

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

export function HeaderUserMenu({ trigger }: { trigger?: ReactNode }) {
  const { user, update } = useCurrentUser()
  const router = useRouter()

  const actualRole = (user as { actualRole?: string } | undefined)?.actualRole ?? user?.role
  const viewMode = (user as { viewMode?: 'admin' | 'personal' } | undefined)?.viewMode ?? 'admin'
  const isAdminIsh = !!actualRole && ADMIN_ROLES.includes(actualRole)

  const { data: linkData } = useQuery({
    queryKey: ['auth', 'personnel-link'],
    queryFn: async () => {
      const res = await fetch('/api/auth/personnel-link')
      return res.json()
    },
    enabled: isAdminIsh,
    staleTime: 5 * 60_000,
  })
  const hasPersonnelLink = !!linkData?.hasPersonnelLink

  // بج «سهامدار»/«پرسنل» — نقش‌های مدیریتی نقش خودشان را نشان می‌دهند
  const { data: membership } = useQuery({
    queryKey: ['auth', 'membership'],
    queryFn: async () => {
      const res = await fetch('/api/auth/membership')
      return res.json()
    },
    staleTime: 5 * 60_000,
  })
  const role = user?.role ?? ''
  const roleLabel =
    role === 'PERSONNEL' ? (membership?.isShareholder ? 'سهامدار' : 'پرسنل') : (ROLE_LABELS[role] ?? role)
  const subtitle = user?.phone || membership?.nationalCode || null

  async function switchPanel(mode: 'admin' | 'personal') {
    await update({ viewMode: mode })
    router.push('/dashboard')
    router.refresh()
  }

  const panelSwitcher = hasPersonnelLink ? (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className="flex items-center gap-2">
        <UserRoundCog className="size-4" />
        پنل
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-48">
        <DropdownMenuRadioGroup
          value={viewMode}
          onValueChange={(value) => switchPanel(value as 'admin' | 'personal')}
        >
          <DropdownMenuRadioItem value="admin" className="flex items-center gap-2 cursor-pointer">
            پنل مدیریت
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="personal" className="flex items-center gap-2 cursor-pointer">
            پنل شخصی من
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  ) : undefined

  return (
    <CoreHeaderUserMenu
      user={{
        name: user?.name,
        subtitle,
        roleLabel,
      }}
      settingsHref={null}
      avatar={
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <UserRound className="size-5 text-primary" />
        </span>
      }
      trigger={trigger}
      onSignOut={() => signOut({ callbackUrl: '/login' })}
      extraMenuItems={panelSwitcher}
    />
  )
}
