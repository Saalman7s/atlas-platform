'use client'

import { ReactNode } from 'react'
import { signOut } from 'next-auth/react'
import Link from 'next/link'
import { Settings, User, UserCircle } from 'lucide-react'
import { useCurrentUser } from '@/hooks/use-current-user'
import { toAbsoluteUrl } from '@/lib/helpers'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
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
              <span className="text-xs text-muted-foreground hover:text-primary">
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
            <UserCircle />
            پروفایل
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/dashboard/settings" className="flex items-center gap-2">
            <User />
            پروفایل من
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/dashboard/settings" className="flex items-center gap-2">
            <Settings />
            تنظیمات
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="p-2 mt-1">
          <Button variant="outline" size="sm" className="w-full" onClick={() => signOut({ callbackUrl: '/login' })}>
            خروج
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
