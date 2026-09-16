'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Building2, Check, ChevronsUpDown } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@atlas/ui'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@atlas/ui'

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

/**
 * فقط برای `SUPER_ADMIN` — تنها نقشی که سازمان فعال نشست را عوض می‌کند. قبلاً برای بقیه (از جمله
 * پرسنل) یک دکمهٔ «سازمان شما» نمایش داده می‌شد که مثل سوییچر سازمان به نظر می‌رسید، در حالی که
 * هر پرسنل/مدیر به یک سازمان وصل است و چیزی برای انتخاب ندارد.
 */
export function HeaderOrganizationSwitcher() {
  const { data: session, status } = useSession()
  // actualRole: مدیری که به «پنل شخصی» سوییچ کرده، role نشستش PERSONNEL می‌شود ولی نقش واقعی‌اش نه
  const actualRole = (session?.user as { actualRole?: string } | undefined)?.actualRole ?? session?.user?.role
  if (status !== 'authenticated' || actualRole !== 'SUPER_ADMIN') return null
  return <OrganizationSwitcherMenu />
}

function OrganizationSwitcherMenu() {
  const router = useRouter()
  const { data: session, update } = useSession()
  const [items, setItems] = useState<OrgItem[]>([])
  const [loading, setLoading] = useState(true)
  const [pendingId, setPendingId] = useState<string | null>(null)

  useEffect(() => {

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
  }, [])

  const currentOrganizationId = session?.user?.organizationId ?? ''
  const currentOrganization = useMemo(
    () => items.find((item) => item.id === currentOrganizationId) ?? null,
    [currentOrganizationId, items]
  )

  const canSwitch = true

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
