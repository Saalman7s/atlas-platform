'use client'

import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import { useCallback } from 'react'
import { useDebounce } from '@/hooks/use-debounce'
import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'

const STATUS_OPTIONS = [
  { value: '', label: 'همه وضعیت‌ها' },
  { value: 'PENDING', label: 'در انتظار' },
  { value: 'PAID', label: 'پرداخت شده' },
  { value: 'PARTIAL', label: 'ناقص' },
  { value: 'OVERDUE', label: 'معوق' },
  { value: 'CANCELLED', label: 'لغو' },
]

export function InstallmentsFilters({ hideStatus }: { hideStatus?: boolean }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const debouncedSearch = useDebounce(search, 300)

  const updateParams = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value); else params.delete(key)
    params.delete('page')
    router.push(`${pathname}?${params.toString()}`)
  }, [searchParams, router, pathname])

  useEffect(() => { updateParams('search', debouncedSearch) }, [debouncedSearch])

  const hasFilters = searchParams.get('search') || searchParams.get('status')

  return (
    <div className="flex flex-wrap gap-3 mb-5">
      <div className="relative flex-1 min-w-48">
        <KeenIcon icon="magnifier" className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
        <Input
          placeholder="جستجو در شماره اعتبار یا نام پرسنل..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pe-9"
        />
      </div>
      {!hideStatus && (
        <select
          className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
          value={searchParams.get('status') || ''}
          onChange={(e) => updateParams('status', e.target.value)}
        >
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => { setSearch(''); router.push(pathname) }}>
          <KeenIcon icon="cross-circle" className="me-1" />
          پاک کردن فیلترها
        </Button>
      )}
    </div>
  )
}
