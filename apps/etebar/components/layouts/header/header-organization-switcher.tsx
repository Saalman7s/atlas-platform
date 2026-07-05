'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Building2, Check, ChevronsUpDown } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

type OrgItem = {
  id: string
  name: string
  code: string
}

type OrgResponse = {
  success: boolean
  data?: {
    items: OrgItem[]
    currentOrganizationId: string | null
    canSwitch: boolean
  }
  error?: string
}

export function HeaderOrganizationSwitcher() {
  const router = useRouter()
  const { data: session, update, status } = useSession()
  const [items, setItems] = useState<OrgItem[]>([])
  const [loading, setLoading] = useState(true)
  const [pendingId, setPendingId] = useState<string | null>(null)

  useEffect(() => {
    if (status !== 'authenticated') return

    let active = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetching effect
    setLoading(true)

    fetch('/api/session/organizations')
      .then(async (res) => {
        const json = (await res.json()) as OrgResponse
        if (!res.ok || !json.success || !json.data) {
          throw new Error(json.error ?? 'خطا در دریافت سازمان‌ها')
        }
        if (active) setItems(json.data.items)
      })
      .catch((error: Error) => {
        if (active) toast.error(error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [status])

  const currentOrganizationId = session?.user?.organizationId ?? ''
  const currentOrganization = useMemo(
    () => items.find((item) => item.id === currentOrganizationId) ?? null,
    [currentOrganizationId, items]
  )

  const canSwitch = session?.user?.role === 'SUPER_ADMIN'

  if (status !== 'authenticated') return null
  if (!canSwitch && !currentOrganization) return null

  async function handleSelect(organizationId: string) {
    if (!canSwitch || organizationId === currentOrganizationId) return

    try {
      setPendingId(organizationId)
      // ذخیره در دیتابیس
      const res = await fetch('/api/session/organization', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId }),
      })
      if (!res.ok) {
        const json = await res.json()
        throw new Error(json.error ?? 'خطا در تغییر سازمان')
      }
      // آپدیت session
      await update({ organizationId })
      toast.success('سازمان فعال تغییر کرد')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'خطا در تغییر سازمان')
    } finally {
      setPendingId(null)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="hidden md:inline-flex gap-2 max-w-[220px]">
          <Building2 className="size-4 shrink-0" />
          <span className="truncate">
            {loading ? 'در حال بارگذاری...' : currentOrganization?.name ?? 'انتخاب سازمان'}
          </span>
          {canSwitch && <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-72" align="end">
        <DropdownMenuLabel>
          {canSwitch ? 'سازمان فعال در این نشست' : 'سازمان شما'}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.map((item) => {
          const selected = item.id === currentOrganizationId
          const pending = item.id === pendingId
          return (
            <DropdownMenuItem
              key={item.id}
              className="flex items-center justify-between gap-3"
              disabled={!canSwitch || pending}
              onClick={() => handleSelect(item.id)}
            >
              <div className="min-w-0 flex flex-col">
                <span className="truncate text-sm">{item.name}</span>
                <span className="truncate text-xs text-muted-foreground">{item.code}</span>
              </div>
              {selected && <Check className="size-4 text-primary shrink-0" />}
              {pending && <span className="text-xs text-muted-foreground shrink-0">...</span>}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
