'use client'

import { ReactNode } from 'react'
import { signOut } from 'next-auth/react'
import Link from 'next/link'
import { LogOut, MonitorCog, Moon, Settings, Sun, UserCircle } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useCurrentUser } from '@/hooks/use-current-user'
import { toAbsoluteUrl } from '@/lib/helpers'
import { Button } from '@/components/ui/button'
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
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
  SUPPLIER: 'فروشگاه',
  ORGANIZATION_ADMIN: 'مدیر سازمان',
  PERSONNEL: 'پرسنل',
}

export function HeaderUserMenu({ trigger }: { trigger?: ReactNode }) {
  const { user } = useCurrentUser()
  const { theme, setTheme } = useTheme()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {trigger ?? (
          <img
            className="size-9 rounded-full border-2 border-input shrink-0 cursor-pointer"
            src={toAbsoluteUrl('/media/avatars/gray/5.png')}
            alt="User Avatar"
          />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" side="bottom" align="end">
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-2">
            <img
              className="w-9 h-9 rounded-full border border-border"
              src={toAbsoluteUrl('/media/avatars/300-2.png')}
              alt="User avatar"
            />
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
                سیستم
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
            خروج از سیستم
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
