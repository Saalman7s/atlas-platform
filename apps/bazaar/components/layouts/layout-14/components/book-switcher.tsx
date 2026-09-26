// Source: apps/bazaar/components/layouts/layout-14/components/org-switcher.tsx (فاز ۱۳)
//
// ⚠️ تفاوت عمدی با OrgSwitcher: آن یکی فقط SUPER_ADMIN را رندر می‌کند، این یکی ADMIN و
// SUPER_ADMIN هر دو — حسابدار همان کاربری است که بین دفاتر جابه‌جا می‌شود (ت۳ در
// docs/bazaar/tasks/phase-24/PACK.md) — و فقط وقتی ماژول حسابداری سازمان روشن است
// (settings.featureAccounting، کارت ۳). و «گران‌ترین خطای این ماژول» سند را در دفتر
// اشتباه زدن است، پس نام دفتر همیشه با نشان رسمی/غیررسمی در دید است، نه فقط یک آیکون.
'use client'

import { useSession } from 'next-auth/react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { BookOpen, Check, ChevronDown } from 'lucide-react'
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@atlas/ui'
import { useStoreSettings } from '@/providers/store-settings-provider'

interface BookSetRow {
  id: string
  code: string
  name: string
  isOfficial: boolean
  isDefault: boolean
  isActive: boolean
}

interface ActiveBookSet {
  id: string
  code: string
  name: string
  isOfficial: boolean
}

export const ACTIVE_BOOK_SET_KEY = ['bazaar-active-book-set'] as const

async function api(url: string, init?: RequestInit) {
  const res = await fetch(url, init)
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'خطای سرور')
  return json
}

export function BookSwitcher() {
  const { data: session } = useSession()
  const role = (session?.user as { role?: string } | undefined)?.role
  const { settings } = useStoreSettings()
  const enabled = (role === 'ADMIN' || role === 'SUPER_ADMIN') && settings.featureAccounting
  const qc = useQueryClient()

  const { data: activeData } = useQuery<{ success: boolean; data: ActiveBookSet | null }>({
    queryKey: ACTIVE_BOOK_SET_KEY,
    queryFn: () => api('/api/book-sets/active'),
    enabled,
  })
  const { data: listData } = useQuery<{ success: boolean; data: { items: BookSetRow[] } }>({
    queryKey: ['bazaar-book-sets'],
    queryFn: () => api('/api/book-sets'),
    enabled,
  })

  const switchMutation = useMutation({
    mutationFn: (bookSetId: string) =>
      api('/api/book-sets/active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookSetId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ACTIVE_BOOK_SET_KEY })
      // دفتر فعال روی همهٔ دادهٔ حسابداری اثر می‌گذارد — ری‌لود کامل ساده‌ترین راهی
      // است که همهٔ query cacheهای صفحهٔ فعلی را هم پاک می‌کند (همان الگوی OrgSwitcher)
      window.location.reload()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (!enabled) return null

  const bookSets = (listData?.data?.items ?? []).filter((b) => b.isActive)
  const activeBookSet = activeData?.data

  // سازمان هنوز هیچ دفتری نساخته — سوییچر یک کشوی خالی نشان نمی‌دهد، فقط راهنمایی به صفحهٔ دفاتر
  if (bookSets.length === 0) {
    return (
      <Button variant="outline" size="sm" className="gap-1.5" asChild>
        <a href="/accounting/books">
          <BookOpen className="size-3.5 shrink-0 text-muted-foreground" />
          <span>ساخت اولین دفتر</span>
        </a>
      </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 max-w-52">
          <BookOpen className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{activeBookSet?.name ?? 'دفتر'}</span>
          {activeBookSet && (
            <Badge variant={activeBookSet.isOfficial ? 'success' : 'secondary'} appearance="light" size="sm">
              {activeBookSet.isOfficial ? 'رسمی' : 'غیررسمی'}
            </Badge>
          )}
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>سوییچ دفتر</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {bookSets.map((b) => (
          <DropdownMenuItem
            key={b.id}
            disabled={switchMutation.isPending}
            onClick={() => {
              if (b.id !== activeBookSet?.id) switchMutation.mutate(b.id)
            }}
          >
            <Check className={`size-4 shrink-0 ${b.id === activeBookSet?.id ? 'opacity-100' : 'opacity-0'}`} />
            <span className="truncate flex-1">{b.name}</span>
            <Badge variant={b.isOfficial ? 'success' : 'secondary'} appearance="light" size="sm">
              {b.isOfficial ? 'رسمی' : 'غیررسمی'}
            </Badge>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
