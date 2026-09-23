// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-1/shared/topbar/user-dropdown-menu.tsx
'use client'

import { ReactNode } from 'react'
import Link from 'next/link'
import { LogOut, MonitorCog, Moon, Settings, Sun, UserCircle } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useTranslation } from 'react-i18next'
import { Button } from '../ui/button'
import { Badge } from '../ui/badge'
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
} from '../ui/dropdown-menu'
import { UserAvatar } from './user-avatar'

interface HeaderUserMenuUser {
  name?: string | null
  subtitle?: string | null
  roleLabel?: string | null
}

interface HeaderUserMenuProps {
  user?: HeaderUserMenuUser | null
  trigger?: ReactNode
  onSignOut?: () => void
  extraMenuItems?: ReactNode
  /** `null` یعنی اپ صفحه‌ی پروفایل ندارد — آیتم و لینکِ نام کاربر رندر نمی‌شوند */
  profileHref?: string | null
  /** `null` یعنی اپ صفحه‌ی تنظیمات ندارد — آیتمش رندر نمی‌شود */
  settingsHref?: string | null
  /** آواتار سفارشی به‌جای حروف اول نام (مثلاً آیکون، برای پرتال بدون نام کاربری) */
  avatar?: ReactNode
}

export function HeaderUserMenu({
  user,
  trigger,
  onSignOut,
  extraMenuItems,
  profileHref = '/dashboard/profile',
  settingsHref = '/dashboard/settings',
  avatar,
}: HeaderUserMenuProps) {
  const { theme, setTheme } = useTheme()
  const { t } = useTranslation()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {trigger ?? (
          <button className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {avatar ?? <UserAvatar name={user?.name} size="md" />}
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" side="bottom" align="end">
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-2">
            {avatar ?? <UserAvatar name={user?.name} size="sm" />}
            <div className="flex flex-col">
              {profileHref ? (
                <Link href={profileHref} className="text-sm text-mono hover:text-primary font-semibold">
                  {user?.name ?? ''}
                </Link>
              ) : (
                <span className="text-sm text-mono font-semibold">{user?.name ?? ''}</span>
              )}
              <span className="text-xs text-muted-foreground">
                {user?.subtitle ?? ''}
              </span>
            </div>
          </div>
          {user?.roleLabel && (
            <Badge variant="primary" appearance="light" size="sm">
              {user.roleLabel}
            </Badge>
          )}
        </div>

        {(profileHref || settingsHref) && <DropdownMenuSeparator />}

        {profileHref && (
          <DropdownMenuItem asChild>
            <Link href={profileHref} className="flex items-center gap-2">
              <UserCircle className="size-4" />
              {t('atlasUi.userMenu.profile', { defaultValue: 'My Profile' })}
            </Link>
          </DropdownMenuItem>
        )}
        {settingsHref && (
          <DropdownMenuItem asChild>
            <Link href={settingsHref} className="flex items-center gap-2">
              <Settings className="size-4" />
              {t('atlasUi.userMenu.settings', { defaultValue: 'Settings' })}
            </Link>
          </DropdownMenuItem>
        )}

        {extraMenuItems && (
          <>
            <DropdownMenuSeparator />
            {extraMenuItems}
          </>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="flex items-center gap-2">
            <MonitorCog className="size-4" />
            {t('atlasUi.userMenu.displayMode', { defaultValue: 'Display Mode' })}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-40">
            <DropdownMenuRadioGroup value={theme ?? 'system'} onValueChange={setTheme}>
              <DropdownMenuRadioItem value="light" className="flex items-center gap-2 cursor-pointer">
                <Sun className="size-4" />
                {t('atlasUi.userMenu.displayModeLight', { defaultValue: 'Light' })}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark" className="flex items-center gap-2 cursor-pointer">
                <Moon className="size-4" />
                {t('atlasUi.userMenu.displayModeDark', { defaultValue: 'Dark' })}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system" className="flex items-center gap-2 cursor-pointer">
                <MonitorCog className="size-4" />
                {t('atlasUi.userMenu.displayModeSystem', { defaultValue: 'System' })}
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
            onClick={onSignOut}
          >
            <LogOut className="size-4" />
            {t('atlasUi.userMenu.signOut', { defaultValue: 'Sign out' })}
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
