'use client'

import { signOut } from 'next-auth/react'
import Link from 'next/link'
import { LogOut, MonitorCog, Moon, Settings, Sun, UserCircle } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useCurrentUser } from '@/hooks/use-current-user'
import { Button } from '@atlas/ui'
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
} from '@atlas/ui'
import { Badge } from '@atlas/ui'

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
  ORGANIZATION_ADMIN: 'مدیر سازمان',
  PERSONNEL: 'پرسنل',
}

export function HeaderUserMenu() {
  const { user } = useCurrentUser()
  const { theme, setTheme } = useTheme()

  return (
    <DropdownMenu>
      <div suppressHydrationWarning>
      <DropdownMenuTrigger asChild>
        <img
          className="size-9 rounded-full border-2 border-input shrink-0 cursor-pointer"
          src="/media/avatars/gray/5.png"
          alt="User Avatar"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" side="bottom" align="end">
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-2">
            <div className="size-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
              {user?.name?.charAt(0) ?? 'U'}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold">{user?.name ?? ''}</span>
              <span className="text-xs text-muted-foreground">{user?.email ?? ''}</span>
            </div>
          </div>
          <Badge variant="primary" appearance="light" size="sm">
            {ROLE_LABELS[user?.role ?? ''] ?? user?.role}
          </Badge>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="flex items-center gap-2">
            <MonitorCog className="size-4" />
            حالت نمایش
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-40">
            <DropdownMenuRadioGroup value={theme ?? 'system'} onValueChange={setTheme}>
              <DropdownMenuRadioItem value="light" className="flex items-center gap-2 cursor-pointer">
                <Sun className="size-4" /> روشن
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark" className="flex items-center gap-2 cursor-pointer">
                <Moon className="size-4" /> تاریک
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system" className="flex items-center gap-2 cursor-pointer">
                <MonitorCog className="size-4" /> سیستم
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
      </div>
    </DropdownMenu>
  )
}
