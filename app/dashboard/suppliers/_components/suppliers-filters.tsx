'use client'

import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import { useCallback, useState, useEffect } from 'react'
import { useDebounce } from '@/hooks/use-debounce'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { SUPPLIER_CATEGORIES } from '@/lib/constants/supplier'

export function SuppliersFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const debouncedSearch = useDebounce(search, 300)

  const updateParams = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value); else params.delete(key)
    params.delete('page')
    router.push(`${pathname}?${params.toString()}`)
  }, [searchParams, router, pathname])

  useEffect(() => { updateParams('search', debouncedSearch) }, [debouncedSearch])

  const hasFilters = searchParams.get('search') || searchParams.get('isActive') || searchParams.get('category')

  return (
    <div className="flex flex-wrap gap-3 mb-5">
      <div className="relative flex-1 min-w-48">
        <KeenIcon icon="magnifier" className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
        <Input placeholder="نام، کد یا نام مالک..." value={search} onChange={(e) => setSearch(e.target.value)} className="pe-9" />
      </div>
      <select className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
        value={searchParams.get('category') || ''}
        onChange={(e) => updateParams('category', e.target.value)}>
        <option value="">همه دسته‌بندی‌ها</option>
        {SUPPLIER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <select className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
        value={searchParams.get('isActive') || ''}
        onChange={(e) => updateParams('isActive', e.target.value)}>
        <option value="">همه وضعیت‌ها</option>
        <option value="true">فعال</option>
        <option value="false">غیرفعال</option>
      </select>
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => { setSearch(''); router.push(pathname) }}>
          <KeenIcon icon="cross-circle" className="me-1" />
          پاک کردن
        </Button>
      )}
    </div>
  )
}
