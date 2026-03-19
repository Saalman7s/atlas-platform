'use client'

import { signOut } from 'next-auth/react'
import { useCurrentUser } from '@/hooks/use-current-user'
import { KeenIcon } from '@/components/ui/keenicons'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
  SUPPLIER: 'فروشگاه',
  ORGANIZATION_ADMIN: 'مدیر سازمان',
  PERSONNEL: 'پرسنل',
}

export function SidebarFooter() {
  const { user } = useCurrentUser()

  return (
    <div className="sidebar-footer flex items-center justify-between gap-2 border-t border-border px-4 py-3 shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center justify-center size-8 rounded-full bg-primary/10 text-primary shrink-0">
          <KeenIcon icon="user" className="text-sm" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground truncate">
            {user?.name ?? '...'}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {ROLE_LABELS[user?.role ?? ''] ?? user?.role}
          </p>
        </div>
      </div>
      <Button
        variant="ghost"
        mode="icon"
        size="sm"
        className="shrink-0 text-muted-foreground hover:text-destructive"
        onClick={() => signOut({ callbackUrl: '/login' })}
        aria-label="خروج از سیستم"
        title="خروج"
      >
        <KeenIcon icon="exit-right" className="text-base" />
      </Button>
    </div>
  )
}
