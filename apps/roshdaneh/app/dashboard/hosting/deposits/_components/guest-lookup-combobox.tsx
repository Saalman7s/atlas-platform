// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/components/customer-form-sheet.tsx (الگوی Popover+Command combobox)
'use client'

import { useState } from 'react'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { UserAvatar } from '@/bonyad/components/ui/user-avatar'
import { Popover, PopoverContent, PopoverTrigger } from '@atlas/ui'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@atlas/ui'
import { useDebounce } from '@/bonyad/hooks/use-debounce'
import { useSearchPresentPersons, type PresentPerson } from '@/bonyad/hooks/use-deposits'

export function GuestLookupCombobox({
  onSelect,
  groupId,
}: {
  onSelect: (person: PresentPerson) => void
  /** وقتی مقداردهی شود، جست‌وجو فقط بین اعضای همین گروه انجام می‌شود (نه کل مستأجر). */
  groupId?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, 300)
  const { data, isFetching } = useSearchPresentPersons(debouncedQuery, groupId)
  const results = data?.data ?? []

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between">
          <span className="flex items-center gap-2 text-muted-foreground">
            <KeenIcon icon="search-list" className="text-sm" />
            جست‌وجوی میهمان با نام، کد ملی، شماره کارت یا موبایل...
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[420px] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder={groupId ? 'جست‌وجو در اعضای گروه...' : 'حداقل ۲ حرف/رقم تایپ کنید...'}
          />
          <CommandList>
            {!groupId && query.trim().length < 2 ? (
              <CommandEmpty>برای جست‌وجو حداقل ۲ کاراکتر وارد کنید.</CommandEmpty>
            ) : isFetching ? (
              <CommandEmpty>در حال جست‌وجو...</CommandEmpty>
            ) : results.length === 0 ? (
              <CommandEmpty>میهمانی با این مشخصات پیدا نشد.</CommandEmpty>
            ) : (
              <CommandGroup>
                {results.map((person) => (
                  <CommandItem
                    key={person.id}
                    value={person.id}
                    onSelect={() => {
                      onSelect(person)
                      setOpen(false)
                      setQuery('')
                    }}
                  >
                    <UserAvatar name={`${person.firstName} ${person.lastName}`} size="sm" />
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">
                        {person.firstName} {person.lastName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {[
                          person.nationalCode ? `کد ملی ${person.nationalCode}` : null,
                          person.card ? `کارت #${person.card.number}` : null,
                          person.mobile ?? null,
                        ]
                          .filter(Boolean)
                          .join(' | ')}
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
