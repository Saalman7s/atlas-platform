'use client'

import { ReactNode } from 'react'
import { signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { LogOut, MonitorCog, Moon, Settings, Sun, UserCircle, UserRoundCog } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useCurrentUser } from '@/hooks/use-current-user'
import { Button } from '@atlas/ui'
import { UserAvatar } from '@/components/ui/user-avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@atlas/ui'
import { Badge } from '@atlas/ui'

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
  const { theme, setTheme } = useTheme()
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

  async function switchPanel(mode: 'admin' | 'personal') {
    await update({ viewMode: mode })
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {trigger ?? (
          <button className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <UserAvatar name={user?.name} size="md" />
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" side="bottom" align="end">
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-2">
            <UserAvatar name={user?.name} size="sm" />
            <div className="flex flex-col">
              <Link href="/dashboard/profile" className="text-sm text-mono hover:text-primary font-semibold">
                {user?.name ?? ''}
              </Link>
              <span className="text-xs text-muted-foreground">
                {user?.email ?? ''}
              </span>
            </div>
          </div>
          <Badge variant="primary" appearance="light" size="sm">
            {ROLE_LABELS[user?.role ?? ''] ?? user?.role}
          </Badge>
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href="/dashboard/profile" className="flex items-center gap-2">
            <UserCircle className="size-4" />
            پروفایل من
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/dashboard/settings" className="flex items-center gap-2">
            <Settings className="size-4" />
            تنظیمات
          </Link>
        </DropdownMenuItem>

        {hasPersonnelLink && (
          <>
            <DropdownMenuSeparator />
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
          </>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="flex items-center gap-2">
            <MonitorCog className="size-4" />
            حالت نمایش
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-40">
            <DropdownMenuRadioGroup
              value={theme ?? 'system'}
              onValueChange={(value) => setTheme(value)}
            >
              <DropdownMenuRadioItem value="light" className="flex items-center gap-2 cursor-pointer">
                <Sun className="size-4" />
                روشن
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark" className="flex items-center gap-2 cursor-pointer">
                <Moon className="size-4" />
                تاریک
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system" className="flex items-center gap-2 cursor-pointer">
                <MonitorCog className="size-4" />
                سامانه
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSeparator />

        <div className="p-2">
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-1.5"
            onClick={() => signOut({ callbackUrl: '/login' })}
          >
            <LogOut className="size-4" />
            خروج از سامانه
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
