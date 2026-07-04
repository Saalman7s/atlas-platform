// Source: apps/mizban/app/dashboard/users/_components/users-table.tsx (نمایش فقط-خواندنی کاربران یک مستأجر)
'use client'

import { toJalaliDateTime } from '@atlas/persian-date'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
} from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { roleLabels } from '@/lib/constants/tenant'
import { useTenantUsers } from '@/hooks/use-tenants'

interface TenantUsersSheetProps {
  tenantId: string | null
  tenantName?: string
  onOpenChange: (open: boolean) => void
}

export function TenantUsersSheet({ tenantId, tenantName, onOpenChange }: TenantUsersSheetProps) {
  const { data, isLoading } = useTenantUsers(tenantId)
  const users: Array<{ id: string; fullName: string; username: string; role: string; active: boolean; createdAt: string }> =
    data?.data ?? []

  return (
    <Sheet open={!!tenantId} onOpenChange={(open) => !open && onOpenChange(false)}>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>کاربران {tenantName ?? 'مستأجر'}</SheetTitle>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-3">
          {isLoading ? (
            <>
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </>
          ) : users.length === 0 ? (
            <p className="text-sm text-muted-foreground">این مستأجر هنوز کاربری ندارد.</p>
          ) : (
            users.map((u) => (
              <div key={u.id} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">{u.fullName}</p>
                  <p className="text-xs text-muted-foreground font-mono">{u.username}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{roleLabels[u.role] ?? u.role}</Badge>
                  {u.active ? (
                    <Badge variant="success">فعال</Badge>
                  ) : (
                    <Badge variant="destructive">غیرفعال</Badge>
                  )}
                </div>
              </div>
            ))
          )}
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}
