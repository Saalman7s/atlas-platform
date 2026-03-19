'use client'
import { useCallback } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { employmentTypeLabels, personnelStatusLabels, departments } from '@/lib/constants/personnel'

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

  const clear = () => router.push(pathname)

  const hasFilters = searchParams.get('search') || searchParams.get('status') ||
    searchParams.get('department') || searchParams.get('employmentType')

  return (
    <div className="flex flex-wrap gap-3 items-center mb-4">
      <div className="relative flex-1 min-w-[200px]">
        <KeenIcon icon="magnifier" className="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
        <Input
          placeholder="جستجو در نام، کد پرسنلی، کد ملی، موبایل..."
          className="ps-9"
          defaultValue={searchParams.get('search') ?? ''}
          onChange={e => {
            clearTimeout((window as any).__searchTimer)
            ;(window as any).__searchTimer = setTimeout(() => update('search', e.target.value), 300)
          }}
        />
      </div>

      <select
        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        value={searchParams.get('status') ?? ''}
        onChange={e => update('status', e.target.value)}
      >
        <option value="">همه وضعیت‌ها</option>
        {Object.entries(personnelStatusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>

      <select
        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        value={searchParams.get('department') ?? ''}
        onChange={e => update('department', e.target.value)}
      >
        <option value="">همه واحدها</option>
        {departments.map(d => <option key={d} value={d}>{d}</option>)}
      </select>

      <select
        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        value={searchParams.get('employmentType') ?? ''}
        onChange={e => update('employmentType', e.target.value)}
      >
        <option value="">همه انواع استخدام</option>
        {Object.entries(employmentTypeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>

      {hasFilters && (
        <Button variant="outline" size="sm" onClick={clear}>
          <KeenIcon icon="cross" className="me-1 text-xs" />
          پاک کردن
        </Button>
      )}
    </div>
  )
}
