'use client'
import { ListToolbar } from '@atlas/ui'
import { useUrlDebouncedSearch, useUrlFilterUpdater } from '@/hooks/use-url-debounced-search'
import { useSearchParams } from 'next/navigation'
import { employmentTypeLabels, personnelStatusLabels } from '@/lib/constants/personnel'
import { useTranslation } from '@/hooks/useTranslation'
import { ATTENDANCE_FILTER_VALUES, ROSTER_FILTER_VALUES } from '@/lib/personnel/roster-display'
import { IDENTITY_FILTER_VALUES } from '@/lib/personnel/identity-display'

export function PersonnelFilters() {
  const searchParams = useSearchParams()
  const { search, setSearch } = useUrlDebouncedSearch()
  const update = useUrlFilterUpdater()
  const { t } = useTranslation()

  const activeFilters: Record<string, string[]> = {
    status: searchParams.get('status') ? [searchParams.get('status')!] : [],
    employmentType: searchParams.get('employmentType') ? [searchParams.get('employmentType')!] : [],
    roster: searchParams.get('roster') ? [searchParams.get('roster')!] : [],
    attendance: searchParams.get('attendance') ? [searchParams.get('attendance')!] : [],
    identity: searchParams.get('identity') ? [searchParams.get('identity')!] : [],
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
        {
          key: 'roster',
          label: t('personnel.roster.label'),
          options: ROSTER_FILTER_VALUES.map((v) => ({ value: v, label: t(`personnel.roster.status.${v}`) })),
        },
        {
          key: 'attendance',
          label: t('personnel.attendance.label'),
          options: ATTENDANCE_FILTER_VALUES.map((v) => ({ value: v, label: t(`personnel.attendance.status.${v}`) })),
        },
        {
          key: 'identity',
          label: t('personnel.identity.label'),
          options: IDENTITY_FILTER_VALUES.map((v) => ({ value: v, label: t(`identity.status.${v}`) })),
        },
      ]}
      activeFilters={activeFilters}
      onFilterChange={(key, values) => update(key, values[0] ?? '')}
    />
  )
}
