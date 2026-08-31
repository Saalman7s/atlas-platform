// Source: apps/bazaar/app/products/hooks/use-debounced-search.ts (دیبانس) + packages/core/ui Command/Popover
//
// افزودن دستی کالا به سبد وقتی اسکن ممکن نیست. تا ۱۴۰۵/۰۶/۰۹ فقط کالاهای
// `noBarcode=true` را نشان می‌داد؛ ولی حالت شایع‌تر «بارکد دارد و اسکن نمی‌شود» است
// (برچسب کنده شده، بارکد هنوز ثبت نشده، بارکدخوان نمی‌خواند). حالا همهٔ کالاهای فعال
// می‌آیند و وضعیت بارکد هر کدام نشان داده می‌شود.
'use client'

import { useState } from 'react'
import {
  Badge,
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  KeenIcon,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@atlas/ui'
import { useDebouncedSearch } from '../../products/hooks/use-debounced-search'
import { useNoBarcodeProductSearch } from '../hooks/use-pos'
import { formatToman } from '../../products/lib/format'
import type { NoBarcodeProduct } from '../types'

export function NoBarcodeSearch({ onSelect }: { onSelect: (product: NoBarcodeProduct) => void }) {
  const [open, setOpen] = useState(false)
  const { search, debouncedSearch, setSearch, resetSearch } = useDebouncedSearch()
  const { data, isFetching } = useNoBarcodeProductSearch(debouncedSearch)
  const items = data?.data ?? []

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-start sm:w-auto">
          <KeenIcon icon="magnifier" className="me-2 size-4" />
          افزودن کالا با نام
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="نام کالا، SKU یا بارکد..."
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {isFetching && (
              <div className="py-6 text-center text-sm text-muted-foreground">در حال جست‌وجو...</div>
            )}
            {!isFetching && debouncedSearch && items.length === 0 && (
              <CommandEmpty>کالایی با این نام یافت نشد</CommandEmpty>
            )}
            <CommandGroup>
              {items.map((product) => (
                <CommandItem
                  key={product.id}
                  value={product.id}
                  onSelect={() => {
                    onSelect(product)
                    setOpen(false)
                    resetSearch()
                  }}
                  className="cursor-pointer"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate">{product.name}</span>
                      <span className="flex items-center gap-1.5">
                        <span className="text-xs text-muted-foreground font-mono" dir="ltr">
                          {product.sku}
                        </span>
                        {/* اپراتور باید بداند چرا این کالا اسکن نشد */}
                        {product.noBarcode ? (
                          <Badge variant="secondary" appearance="light" size="sm">بدون بارکد</Badge>
                        ) : !product.hasBarcode ? (
                          <Badge variant="warning" appearance="light" size="sm">بارکد ثبت نشده</Badge>
                        ) : null}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground font-mono">
                      {formatToman(product.price)}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
