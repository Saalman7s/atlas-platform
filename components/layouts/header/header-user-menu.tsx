'use client'

import { signOut } from 'next-auth/react'
import Link from 'next/link'
import { useCurrentUser } from '@/hooks/use-current-user'
import { KeenIcon } from '@/components/ui/keenicons'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
  SUPPLIER: 'فروشگاه',
  ORGANIZATION_ADMIN: 'مدیر سازمان',
  PERSONNEL: 'پرسنل',
}

export function HeaderUserMenu() {
  const { user } = useCurrentUser()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="flex items-center gap-2 px-2 h-9 hover:bg-accent"
          aria-label="منوی کاربر"
        >
          <div className="flex items-center justify-center size-7 rounded-full bg-primary/10 text-primary text-xs font-bold">
            {user?.name?.charAt(0) ?? 'U'}
          </div>
          <span className="hidden sm:block text-sm font-medium max-w-[120px] truncate">
            {user?.name ?? '...'}
          </span>
          <KeenIcon icon="down" className="text-xs text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56" sideOffset={4}>
        <DropdownMenuLabel className="p-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-foreground">{user?.name}</span>
            <span className="text-xs text-muted-foreground">{user?.email}</span>
            <span className="text-xs text-primary mt-0.5">
              {ROLE_LABELS[user?.role ?? ''] ?? user?.role}
            </span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard/profile" className="flex items-center gap-2">
            <KeenIcon icon="user" className="text-sm" />
            پروفایل من
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/dashboard/settings" className="flex items-center gap-2">
            <KeenIcon icon="setting-2" className="text-sm" />
            تنظیمات
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive flex items-center gap-2"
          onClick={() => signOut({ callbackUrl: '/login' })}
        >
          <KeenIcon icon="exit-right" className="text-sm" />
          خروج از سیستم
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
