'use client'

// Source: apps/etebar/app/dashboard/suppliers/_components/suppliers-filters.tsx (41 lines,
// `ListToolbar` from `@atlas/ui`)
//
// `useUrlDebouncedSearch` / `useUrlFilterUpdater` are imported from `@atlas/ui`
// (`packages/core/ui/hooks/use-url-filters.ts`, card ۱۸) — etebar's reference still points at its
// own `@/hooks/use-url-debounced-search`, which is the copy card ۱۸ promoted to core. No local
// copy here (rule ۰).
import { useSearchParams } from 'next/navigation'
import {
  ListToolbar,
  useUrlDebouncedSearch,
  useUrlFilterUpdater,
  type FilterGroup,
} from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/persian-date'
import {
  WAYBILL_STATUS_ORDER,
  freightModeLabels,
  waybillStatusLabels,
} from '../_lib/waybill-labels'

interface WaybillsFiltersProps {
  cities: { id: string; name: string }[]
  /**
   * Set for an ISSUER: the origin city the **server** query is already pinned to (§ت۹). The
   * origin filter is then not offered at all — a select that cannot change anything is worse than
   * no select, and the restriction is not something the client could lift anyway.
   */
  lockedCityName: string | null
}

export function WaybillsFilters({ cities, lockedCityName }: WaybillsFiltersProps) {
  const searchParams = useSearchParams()
  const { search, setSearch } = useUrlDebouncedSearch()
  const update = useUrlFilterUpdater()

  const cityOptions = cities.map((city) => ({ value: city.id, label: city.name }))

  const filters: FilterGroup[] = [
    {
      key: 'status',
      label: 'وضعیت',
      options: WAYBILL_STATUS_ORDER.map((status) => ({
        value: status,
        label: waybillStatusLabels[status],
      })),
    },
    ...(lockedCityName ? [] : [{ key: 'origin', label: 'شهر مبدأ', options: cityOptions }]),
    { key: 'dest', label: 'شهر مقصد', options: cityOptions },
    {
      key: 'mode',
      label: 'نوع کرایه',
      options: [
        { value: 'PREPAID', label: freightModeLabels.PREPAID },
        { value: 'COLLECT', label: freightModeLabels.COLLECT },
      ],
    },
  ]

  const activeFilters: Record<string, string[]> = Object.fromEntries(
    filters.map((group) => {
      const value = searchParams.get(group.key)
      return [group.key, value ? [value] : []]
    }),
  )

  const from = searchParams.get('from') ?? ''
  const to = searchParams.get('to') ?? ''

  return (
    <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
      <ListToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder="شماره بارنامه، فرستنده، گیرنده، شماره تماس یا شرح بار..."
        searchClassName="ps-9 w-full sm:w-80"
        filters={filters}
        activeFilters={activeFilters}
        // `ListToolbar` is a multi-select checkbox list; each of these columns is a single value in
        // the URL, so the last checked box wins and unchecking clears the param.
        onFilterChange={(key, values) => update(key, values[values.length - 1] ?? '')}
        extra={
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground">تاریخ صدور از</span>
            <JalaliDatePicker
              value={from}
              onChange={(iso) => update('from', iso)}
              placeholder="ابتدای بازه"
              className="w-40"
              maxDate={to || undefined}
            />
            <span className="text-xs text-muted-foreground">تا</span>
            <JalaliDatePicker
              value={to}
              onChange={(iso) => update('to', iso)}
              placeholder="پایان بازه"
              className="w-40"
              minDate={from || undefined}
            />
          </div>
        }
      />
      {lockedCityName && (
        <p className="mt-3 text-xs text-muted-foreground">
          شهر مبدأ روی «{lockedCityName}» ثابت است — متصدی صدور بارنامه‌ی شهرهای دیگر را نمی‌بیند.
        </p>
      )}
    </div>
  )
}
