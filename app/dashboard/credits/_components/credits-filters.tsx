'use client'

import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import { useCallback } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { useDebounce } from '@/hooks/use-debounce'
import { creditStatusLabels, creditTypeLabels } from '@/lib/constants/credit'
import { useState, useEffect } from 'react'

export function CreditsFilters() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const [searchValue, setSearchValue] = useState(searchParams.get('search') ?? '')
  const debouncedSearch = useDebounce(searchValue, 300)

  const status = searchParams.get('status') ?? ''
  const creditType = searchParams.get('creditType') ?? ''
  const hasFilters = !!(searchValue || status || creditType)

  useEffect(() => {
    const sp = new URLSearchParams(searchParams.toString())
    if (debouncedSearch) {
      sp.set('search', debouncedSearch)
    } else {
      sp.delete('search')
    }
    sp.set('page', '1')
    router.push(`${pathname}?${sp}`)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  function setFilter(key: string, value: string) {
    const sp = new URLSearchParams(searchParams.toString())
    if (value) { sp.set(key, value) } else { sp.delete(key) }
    sp.set('page', '1')
    router.push(`${pathname}?${sp}`)
  }

  function clearFilters() {
    setSearchValue('')
    router.push(pathname)
  }

  return (
    <div className="flex flex-wrap items-center gap-3 mb-5">
      {/* جستجو */}
      <div className="relative flex-1 min-w-48">
        <KeenIcon icon="search-list" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm pointer-events-none" />
        <Input
          type="text"
          placeholder="جستجو در شماره اعتبار، نام پرسنل..."
          value={searchValue}
          onChange={e => setSearchValue(e.target.value)}
          className="pr-9"
          aria-label="جستجو"
        />
      </div>

      {/* فیلتر وضعیت */}
      <select
        value={status}
        onChange={e => setFilter('status', e.target.value)}
        className="rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring min-w-36"
        aria-label="فیلتر وضعیت"
      >
        <option value="">همه وضعیت‌ها</option>
        {Object.entries(creditStatusLabels).map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>

      {/* فیلتر نوع */}
      <select
        value={creditType}
        onChange={e => setFilter('creditType', e.target.value)}
        className="rounded-lg border border-input px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring min-w-36"
        aria-label="فیلتر نوع اعتبار"
      >
        <option value="">همه انواع</option>
        {Object.entries(creditTypeLabels).map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>

      {/* پاک کردن فیلترها */}
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground hover:text-foreground gap-1">
          <KeenIcon icon="cross" className="text-xs" />
          پاک کردن
        </Button>
      )}
    </div>
  )
}
