'use client'

// Source: `apps/etebar/app/dashboard/suppliers/_components/suppliers-filters.tsx` (`ListToolbar`
// shape) + `app/dashboard/waybills/_components/waybills-filters.tsx` (card 8 — the Jalali
// date-range `extra` slot, same two `JalaliDatePicker`s).
//
// `useUrlDebouncedSearch`/`useUrlFilterUpdater` come from `@atlas/ui` (card ۱۸ promoted them from
// etebar's `@/hooks/use-url-debounced-search`) — no local copy here, even though this card's own
// copy table asked for one; cards 8/11 already import the same promoted hooks, so a fourth local
// copy would be the exact drift card ۱۸ exists to stop.
//
// Shared by both `monthly/page.tsx` and `settlement/page.tsx` (rule 3: colocated under this
// card's own `_components/`, not a new `apps/barname/hooks/**` this card does not own) — one
// filter bar, so the two reports' date-range/city filters cannot drift apart in label or shape.
import { useSearchParams } from 'next/navigation'
import { ListToolbar, useUrlDebouncedSearch, useUrlFilterUpdater } from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/persian-date'

export interface ReportFiltersProps {
  cities: { id: string; name: string }[]
}

/**
 * `search` filters the already-aggregated rows by city name client-side-equivalent (filtered in
 * the server component after the query — see `_lib/report-query.ts#matchesCityName`), not a new
 * Prisma clause: these reports have one row per city(-month), nothing finer-grained to search.
 */
export function ReportFilters({ cities }: ReportFiltersProps) {
  const searchParams = useSearchParams()
  const { search, setSearch } = useUrlDebouncedSearch()
  const update = useUrlFilterUpdater()

  const cityOptions = cities.map((city) => ({ value: city.id, label: city.name }))
  const activeCity = searchParams.get('city')
  const from = searchParams.get('from') ?? ''
  const to = searchParams.get('to') ?? ''

  return (
    <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
      <ListToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder="جستجوی نام شهر…"
        filters={[{ key: 'city', label: 'شهر مقصد', options: cityOptions }]}
        activeFilters={{ city: activeCity ? [activeCity] : [] }}
        onFilterChange={(key, values) => update(key, values[values.length - 1] ?? '')}
        extra={
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground">بازه‌ی ماهانه از</span>
            <JalaliDatePicker value={from} onChange={(iso) => update('from', iso)} placeholder="ابتدای بازه" className="w-40" maxDate={to || undefined} />
            <span className="text-xs text-muted-foreground">تا</span>
            <JalaliDatePicker value={to} onChange={(iso) => update('to', iso)} placeholder="پایان بازه" className="w-40" minDate={from || undefined} />
          </div>
        }
      />
    </div>
  )
}
