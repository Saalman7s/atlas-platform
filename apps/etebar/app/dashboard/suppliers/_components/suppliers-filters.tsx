'use client'
import { ListToolbar } from '@/components/common/list-toolbar'
import { useUrlDebouncedSearch, useUrlFilterUpdater } from '@/hooks/use-url-debounced-search'
import { useSearchParams } from 'next/navigation'
import { SUPPLIER_CATEGORIES } from '@/lib/constants/supplier'

export function SuppliersFilters() {
  const searchParams = useSearchParams()
  const { search, setSearch } = useUrlDebouncedSearch()
  const update = useUrlFilterUpdater()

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
