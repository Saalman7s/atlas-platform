// Source: apps/bazaar/app/(protected)/users/components/user-list.tsx (همان الگو)
'use client'

import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { MoreVertical } from 'lucide-react'
import { Card, CardHeader, CardTable } from '@atlas/ui'
import { Button, Badge, EmptyState } from '@atlas/ui'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { useOrganizations, usePatchOrganization } from '../hooks/use-organizations'
import type { OrganizationRow } from '../types'
import { OrganizationFormDialog } from './organization-form-dialog'

export function OrganizationList() {
  const [createOpen, setCreateOpen] = useState(false)
  const { data, isLoading } = useOrganizations()
  const patchMutation = usePatchOrganization()
  const qc = useQueryClient()

  const items = data?.data ?? []

  return (
    <>
      <Card>
        <CardHeader className="flex items-center justify-between py-5 gap-2.5">
          <div>
            <p className="text-sm font-medium">فهرست سازمان‌ها</p>
            <p className="text-xs text-muted-foreground">مدیریت مستأجرها — هر سازمان دادهٔ کاملاً جدا دارد</p>
          </div>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            سازمان جدید
          </Button>
        </CardHeader>

        <CardTable>
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/30">
              <tr>
                <th className="px-5 py-3 text-right font-medium text-muted-foreground">نام</th>
                <th className="px-5 py-3 text-right font-medium text-muted-foreground">اسلاگ</th>
                <th className="px-5 py-3 text-right font-medium text-muted-foreground">ماژول‌ها</th>
                <th className="px-5 py-3 text-right font-medium text-muted-foreground">وضعیت</th>
                <th className="w-14" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading
                ? Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}>
                      <td className="px-5 py-3"><Skeleton className="h-4 w-32" /></td>
                      <td className="px-5 py-3"><Skeleton className="h-4 w-24" /></td>
                      <td className="px-5 py-3"><Skeleton className="h-5 w-20" /></td>
                      <td className="px-5 py-3"><Skeleton className="h-5 w-12" /></td>
                      <td />
                    </tr>
                  ))
                : items.map((o) => (
                    <tr key={o.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3 font-medium">{o.name}</td>
                      <td className="px-5 py-3 text-muted-foreground" dir="ltr">{o.slug}</td>
                      <td className="px-5 py-3">
                        <div className="flex gap-1.5 flex-wrap">
                          {o.featureSponsor && <Badge variant="secondary" className="text-xs">شرکت پشتیبان</Badge>}
                          {o.featureExhibition && <Badge variant="secondary" className="text-xs">نمایشگاه</Badge>}
                          {o.featureCapital && <Badge variant="secondary" className="text-xs">سرمایه</Badge>}
                          {!o.featureSponsor && !o.featureExhibition && !o.featureCapital && <span className="text-xs text-muted-foreground">—</span>}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant={o.isActive ? 'success' : 'destructive'}>{o.isActive ? 'فعال' : 'غیرفعال'}</Badge>
                      </td>
                      <td className="px-5 py-3">
                        <OrgActions
                          org={o}
                          onToggle={() => {
                            patchMutation.mutate({ id: o.id, isActive: !o.isActive })
                            // اگر همین سازمان الان «فعال» انتخابی سوپرادمین بود، سوییچر باید دوباره حل شود
                            qc.invalidateQueries({ queryKey: ['bazaar-active-org'] })
                          }}
                          disabled={patchMutation.isPending}
                        />
                      </td>
                    </tr>
                  ))}
              {!isLoading && items.length === 0 && (
                <tr><td colSpan={5} className="py-8"><EmptyState title="سازمانی یافت نشد" description="هنوز سازمانی ثبت نشده" illustration="18" /></td></tr>
              )}
            </tbody>
          </table>
        </CardTable>
      </Card>

      <OrganizationFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  )
}

function OrgActions({
  org,
  onToggle,
  disabled,
}: {
  org: OrganizationRow
  onToggle: () => void
  disabled: boolean
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" mode="icon" size="sm"><MoreVertical className="size-4" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem disabled={disabled} onClick={onToggle}>
          {org.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
