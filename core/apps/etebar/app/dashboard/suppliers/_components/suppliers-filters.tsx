'use client'
import { useCallback, useState, useEffect } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useDebounce } from '@/hooks/use-debounce'
import { ListToolbar } from '@/components/common/list-toolbar'
import { SUPPLIER_CATEGORIES } from '@/lib/constants/supplier'

export function SuppliersFilters() {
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
    category: searchParams.get('category') ? [searchParams.get('category')!] : [],
    isActive: searchParams.get('isActive') ? [searchParams.get('isActive')!] : [],
  }

  return (
    <ListToolbar
      search={search}
      onSearch={setSearch}
      searchPlaceholder="نام، کد یا نام مالک فروشگاه..."
      filters={[
        {
          key: 'category',
          label: 'دسته‌بندی',
          options: SUPPLIER_CATEGORIES.map((c) => ({ value: c, label: c })),
        },
        {
          key: 'isActive',
          label: 'وضعیت',
          options: [
            { value: 'true', label: 'فعال' },
            { value: 'false', label: 'غیرفعال' },
          ],
        },
      ]}
      activeFilters={activeFilters}
      onFilterChange={(key, values) => update(key, values[0] ?? '')}
    />
  )
}
