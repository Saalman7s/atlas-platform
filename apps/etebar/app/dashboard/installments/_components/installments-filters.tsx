'use client'
import { ListToolbar } from '@/components/common/list-toolbar'
import { useUrlDebouncedSearch, useUrlFilterUpdater } from '@/hooks/use-url-debounced-search'
import { useSearchParams } from 'next/navigation'

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'در انتظار' },
  { value: 'PAID', label: 'پرداخت شده' },
  { value: 'PARTIAL', label: 'ناقص' },
  { value: 'OVERDUE', label: 'معوق' },
  { value: 'CANCELLED', label: 'لغو' },
]

export function InstallmentsFilters({ hideStatus }: { hideStatus?: boolean }) {
  const searchParams = useSearchParams()
  const { search, setSearch } = useUrlDebouncedSearch()
  const update = useUrlFilterUpdater()

  const activeFilters: Record<string, string[]> = {
    status: searchParams.get('status') ? [searchParams.get('status')!] : [],
  }

  return (
    <ListToolbar
      search={search}
      onSearch={setSearch}
      searchPlaceholder="جستجو: نام پرسنل، شماره فاکتور، کد PXD..."
      filters={hideStatus ? [] : [
        { key: 'status', label: 'وضعیت', options: STATUS_OPTIONS },
      ]}
      activeFilters={activeFilters}
      onFilterChange={(key, values) => update(key, values[0] ?? '')}
    />
  )
}
