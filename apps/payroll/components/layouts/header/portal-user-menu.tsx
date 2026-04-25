'use client'

import { useRouter } from 'next/navigation'
import { LogOut, MonitorCog, Moon, Sun, UserCircle } from 'lucide-react'
import { useTheme } from 'next-themes'
import { usePersonnelSession } from '@/hooks/use-personnel-session'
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

export function PortalUserMenu() {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const { personnel, isLoading } = usePersonnelSession()

  const handleLogout = () => {
    document.cookie = 'personnel_token=; path=/; max-age=0'
    router.push('/login')
  }

  return (
    <DropdownMenu>
      <div suppressHydrationWarning>
      <DropdownMenuTrigger asChild>
        <div className="size-9 rounded-full border border-border shrink-0 cursor-pointer bg-primary/10 flex items-center justify-center">
          <UserCircle className="size-5 text-primary" />
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" side="bottom" align="end">
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-2">
            <div className="size-9 rounded-full bg-primary/10 flex items-center justify-center">
              <UserCircle className="size-5 text-primary" />
            </div>
            <div className="flex flex-col">
              {isLoading ? (
                <>
                  <span className="text-sm font-semibold">در حال بارگذاری...</span>
                </>
              ) : (
                <>
                  <span className="text-sm font-semibold">{personnel?.firstName} {personnel?.lastName}</span>
                  <span className="text-xs text-muted-foreground">کد ملی: {personnel?.nationalCode}</span>
                </>
              )}
            </div>
          </div>
          {personnel && (
            <Badge variant="secondary" appearance="light" size="sm">
              {personnel.personnelCode}
            </Badge>
          )}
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
            onClick={handleLogout}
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
