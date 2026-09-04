// فاز ۱۳ — سوییچ سازمان، فقط برای SUPER_ADMIN. کنار منوی کاربر در هدر.
'use client'

import { useSession } from 'next-auth/react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Building2, Check, ChevronDown } from 'lucide-react'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@atlas/ui'

interface OrgRow {
  id: string
  name: string
  isActive: boolean
}

interface ActiveOrg {
  id: string
  name: string
}

async function api(url: string, init?: RequestInit) {
  const res = await fetch(url, init)
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'خطای سرور')
  return json
}

export function OrgSwitcher() {
  const { data: session } = useSession()
  const role = (session?.user as { role?: string } | undefined)?.role
  const enabled = role === 'SUPER_ADMIN'
  const qc = useQueryClient()

  const { data: activeData } = useQuery<{ success: boolean; data: ActiveOrg }>({
    queryKey: ['bazaar-active-org'],
    queryFn: () => api('/api/organizations/active'),
    enabled,
  })
  const { data: listData } = useQuery<{ success: boolean; data: OrgRow[] }>({
    queryKey: ['bazaar-organizations'],
    queryFn: () => api('/api/organizations'),
    enabled,
  })

  const switchMutation = useMutation({
    mutationFn: (organizationId: string) =>
      api('/api/organizations/active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-active-org'] })
      // سازمان فعال روی تقریباً همهٔ داده‌های صفحه اثر می‌گذارد (محصولات، فاکتورها،
      // گزارش‌ها، تنظیمات، کاربران) — ری‌لود کامل ساده‌ترین راهی است که همهٔ
      // query cacheهای صفحهٔ فعلی را هم پاک می‌کند، نه فقط این دو query.
      window.location.reload()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (!enabled) return null

  const orgs = (listData?.data ?? []).filter((o) => o.isActive)
  const activeOrg = activeData?.data

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 max-w-40">
          <Building2 className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{activeOrg?.name ?? 'سازمان'}</span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>سوییچ سازمان</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {orgs.map((o) => (
          <DropdownMenuItem
            key={o.id}
            disabled={switchMutation.isPending}
            onClick={() => {
              if (o.id !== activeOrg?.id) switchMutation.mutate(o.id)
            }}
          >
            <Check className={`size-4 shrink-0 ${o.id === activeOrg?.id ? 'opacity-100' : 'opacity-0'}`} />
            <span className="truncate">{o.name}</span>
          </DropdownMenuItem>
        ))}
        {orgs.length === 0 && (
          <div className="px-2 py-1.5 text-xs text-muted-foreground">سازمانی یافت نشد</div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
