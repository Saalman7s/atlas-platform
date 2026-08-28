// Source: apps/bazaar/app/products/hooks/use-debounced-search.ts (دیبانس) + packages/core/ui Command/Popover
// افزودن کالای بدون بارکد (noBarcode=true) به سبد از طریق جست‌وجوی نام — این کالاها را
// نمی‌شود اسکن کرد، پس مسیر ورودشان به سبد جدا از BarcodeScannerInput است
'use client'

import { useState } from 'react'
import {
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
          افزودن کالای بدون بارکد با نام
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="نام کالای بدون بارکد..."
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {isFetching && <div className="py-6 text-center text-sm text-muted-foreground">در حال جست‌وجو...</div>}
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
                    <div className="flex flex-col">
                      <span>{product.name}</span>
                      <span className="text-xs text-muted-foreground font-mono" dir="ltr">{product.sku}</span>
                    </div>
                    <span className="text-xs text-muted-foreground font-mono">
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
