'use client'

import { X, Search, Filter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export interface FilterOption {
  value: string
  label: string
  count?: number
}

export interface FilterGroup {
  key: string
  label: string
  options: FilterOption[]
}

interface ListToolbarProps {
  search: string
  onSearch: (v: string) => void
  searchPlaceholder?: string
  searchClassName?: string
  filters?: FilterGroup[]
  activeFilters?: Record<string, string[]>
  onFilterChange?: (key: string, values: string[]) => void
  extra?: React.ReactNode
}

export function ListToolbar({
  search,
  onSearch,
  searchPlaceholder = 'جستجو...',
  searchClassName,
  filters = [],
  activeFilters = {},
  onFilterChange,
  extra,
}: ListToolbarProps) {
  const totalActive = Object.values(activeFilters).reduce((s, v) => s + v.length, 0)

  function handleCheck(groupKey: string, value: string, checked: boolean) {
    const current = activeFilters[groupKey] ?? []
    const next = checked ? [...current, value] : current.filter((v) => v !== value)
    onFilterChange?.(groupKey, next)
  }

  return (
    <div className="flex items-center gap-2.5 flex-wrap">
      {/* Search */}
      <div className="relative">
        <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
        <Input
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className={searchClassName ?? 'ps-9 w-64'}
        />
        {search.length > 0 && (
          <Button
            mode="icon"
            variant="ghost"
            className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6"
            onClick={() => onSearch('')}
          >
            <X className="size-3" />
          </Button>
        )}
      </div>

      {/* Filter groups */}
      {filters.map((group) => {
        const active = activeFilters[group.key] ?? []
        return (
          <Popover key={group.key}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm">
                <Filter className="size-3.5" />
                {group.label}
                {active.length > 0 && (
                  <Badge size="sm" variant="outline" className="ms-1">
                    {active.length}
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-44 p-3" align="start">
              <div className="space-y-3">
                <div className="text-xs font-medium text-muted-foreground">
                  {group.label}
                </div>
                <div className="space-y-2.5">
                  {group.options.map((opt) => (
                    <div key={opt.value} className="flex items-center gap-2">
                      <Checkbox
                        id={`${group.key}-${opt.value}`}
                        checked={active.includes(opt.value)}
                        onCheckedChange={(checked) =>
                          handleCheck(group.key, opt.value, checked === true)
                        }
                      />
                      <Label
                        htmlFor={`${group.key}-${opt.value}`}
                        className="grow flex items-center justify-between font-normal gap-1.5 cursor-pointer"
                      >
                        {opt.label}
                        {opt.count !== undefined && (
                          <span className="text-muted-foreground text-xs">{opt.count}</span>
                        )}
                      </Label>
                    </div>
                  ))}
                </div>
                {active.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full h-7 text-xs"
                    onClick={() => onFilterChange?.(group.key, [])}
                  >
                    پاک کردن
                  </Button>
                )}
              </div>
            </PopoverContent>
          </Popover>
        )
      })}

      {/* Reset all */}
      {totalActive > 0 && (
        <Button
          variant="ghost"
          size="sm"
          className="text-xs gap-1"
          onClick={() => filters.forEach((g) => onFilterChange?.(g.key, []))}
        >
          <X className="size-3" />
          پاک کردن همه
        </Button>
      )}

      {extra}
    </div>
  )
}
