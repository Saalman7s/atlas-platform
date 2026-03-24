'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useDebounce } from '@/hooks/use-debounce'
import { ListToolbar } from '@/components/common/list-toolbar'

const STATUS_OPTIONS = [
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
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const debouncedSearch = useDebounce(search, 300)

  const update = useCallback((key: string, value: string) => {
    const p = new URLSearchParams(searchParams.toString())
    if (value) p.set(key, value); else p.delete(key)
    p.delete('page')
    router.push(`${pathname}?${p.toString()}`)
  }, [searchParams, router, pathname])

  useEffect(() => { update('search', debouncedSearch) }, [debouncedSearch])

  const activeFilters: Record<string, string[]> = {
    status: searchParams.get('status') ? [searchParams.get('status')!] : [],
  }

  return (
    <ListToolbar
      search={search}
      onSearch={setSearch}
      searchPlaceholder="شماره فاکتور، نام پرسنل..."
      filters={hideStatus ? [] : [
        { key: 'status', label: 'وضعیت', options: STATUS_OPTIONS },
      ]}
      activeFilters={activeFilters}
      onFilterChange={(key, values) => update(key, values[0] ?? '')}
    />
  )
}
