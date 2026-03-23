'use client'

import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { promotionTypeLabels, promotionStatusLabels, promotionChannelLabels, PROMOTION_TYPES, PROMOTION_STATUSES, PROMOTION_CHANNELS } from '@/lib/constants/promotion'

export function PromotionsFilters() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    params.delete('page')
    router.push(`${pathname}?${params.toString()}`)
  }

  function clearFilters() {
    router.push(pathname)
  }

  const hasFilters = searchParams.get('search') || searchParams.get('type') || searchParams.get('status') || searchParams.get('channel')

  return (
    <div className="flex flex-wrap gap-3 mb-5">
      <div className="relative flex-1 min-w-[200px]">
        <KeenIcon icon="magnifier" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pr-9"
          placeholder="جستجو در کد یا عنوان..."
          defaultValue={searchParams.get('search') ?? ''}
          onChange={(e) => setParam('search', e.target.value)}
        />
      </div>

      <Select value={searchParams.get('type') ?? ''} onValueChange={(v) => setParam('type', v === 'all' ? '' : v)}>
        <SelectTrigger className="w-[150px]">
          <SelectValue placeholder="همه انواع" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">همه انواع</SelectItem>
          {PROMOTION_TYPES.map((t) => (
            <SelectItem key={t} value={t}>{promotionTypeLabels[t]}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={searchParams.get('status') ?? ''} onValueChange={(v) => setParam('status', v === 'all' ? '' : v)}>
        <SelectTrigger className="w-[150px]">
          <SelectValue placeholder="همه وضعیت‌ها" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">همه وضعیت‌ها</SelectItem>
          {PROMOTION_STATUSES.map((s) => (
            <SelectItem key={s} value={s}>{promotionStatusLabels[s]}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={searchParams.get('channel') ?? ''} onValueChange={(v) => setParam('channel', v === 'all' ? '' : v)}>
        <SelectTrigger className="w-[150px]">
          <SelectValue placeholder="همه کانال‌ها" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">همه کانال‌ها</SelectItem>
          {PROMOTION_CHANNELS.map((c) => (
            <SelectItem key={c} value={c}>{promotionChannelLabels[c]}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasFilters && (
        <Button variant="outline" size="sm" onClick={clearFilters}>
          <KeenIcon icon="cross" className="me-1" />
          پاک کردن
        </Button>
      )}
    </div>
  )
}
