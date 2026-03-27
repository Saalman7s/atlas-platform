'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useDebounce } from '@/hooks/use-debounce'
import { ListToolbar } from '@/components/common/list-toolbar'
import { creditStatusLabels } from '@/lib/constants/credit'

export function CreditsFilters() {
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
      searchPlaceholder="نام پرسنل یا فروشگاه..."
      filters={[
        {
          key: 'status',
          label: 'وضعیت',
          options: Object.entries(creditStatusLabels).map(([k, v]) => ({ value: k, label: v })),
        },
      ]}
      activeFilters={activeFilters}
      onFilterChange={(key, values) => update(key, values[0] ?? '')}
    />
  )
}
