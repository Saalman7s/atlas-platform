'use client'
import { useCallback } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { ListToolbar } from '@/components/common/list-toolbar'
import { employmentTypeLabels, personnelStatusLabels } from '@/lib/constants/personnel'

export function PersonnelFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const update = useCallback((key: string, value: string) => {
    const p = new URLSearchParams(searchParams.toString())
    if (value) p.set(key, value); else p.delete(key)
    p.set('page', '1')
    router.push(`${pathname}?${p}`)
  }, [searchParams, pathname, router])

  const activeFilters: Record<string, string[]> = {
    status: searchParams.get('status') ? [searchParams.get('status')!] : [],
    employmentType: searchParams.get('employmentType') ? [searchParams.get('employmentType')!] : [],
  }

  return (
    <ListToolbar
      search={searchParams.get('search') ?? ''}
      onSearch={(v) => update('search', v)}
      searchPlaceholder="جستجو در نام، کد پرسنلی، کد ملی..."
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
