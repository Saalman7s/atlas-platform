'use client'
import { ListToolbar } from '@/components/common/list-toolbar'
import { useUrlDebouncedSearch, useUrlFilterUpdater } from '@/hooks/use-url-debounced-search'
import { useSearchParams } from 'next/navigation'
import { employmentTypeLabels, personnelStatusLabels } from '@/lib/constants/personnel'

export function PersonnelFilters() {
  const searchParams = useSearchParams()
  const { search, setSearch } = useUrlDebouncedSearch()
  const update = useUrlFilterUpdater()

  const activeFilters: Record<string, string[]> = {
    status: searchParams.get('status') ? [searchParams.get('status')!] : [],
    employmentType: searchParams.get('employmentType') ? [searchParams.get('employmentType')!] : [],
  }

  return (
    <ListToolbar
      search={search}
      onSearch={setSearch}
      searchPlaceholder="جستجو: نام و نام خانوادگی، کد پرسنلی، کد ملی..."
      filters={[
        {
          key: 'status',
          label: 'وضعیت',
          options: Object.entries(personnelStatusLabels).map(([k, v]) => ({ value: k, label: v })),
        },
        {
          key: 'employmentType',
          label: 'نوع استخدام',
          options: Object.entries(employmentTypeLabels).map(([k, v]) => ({ value: k, label: v })),
        },
      ]}
      activeFilters={activeFilters}
      onFilterChange={(key, values) => update(key, values[0] ?? '')}
    />
  )
}
