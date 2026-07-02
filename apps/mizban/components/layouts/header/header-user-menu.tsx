// Source: apps/etebar/components/layouts/header/header-user-menu.tsx
'use client'

import { ReactNode } from 'react'
import { signOut } from 'next-auth/react'
import Link from 'next/link'
import { LogOut, MonitorCog, Moon, Settings, Sun, UserCircle } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useCurrentUser } from '@/hooks/use-current-user'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/ui/user-avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'

const ROLE_LABELS: Record<string, string> = {
  SUPERADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  RECEPTION: 'پذیرش',
  GATE: 'تردد',
  DEPOSIT: 'امانات',
}

export function HeaderUserMenu({ trigger }: { trigger?: ReactNode }) {
  const { user } = useCurrentUser()
  const { theme, setTheme } = useTheme()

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
                {user?.username ?? ''}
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
