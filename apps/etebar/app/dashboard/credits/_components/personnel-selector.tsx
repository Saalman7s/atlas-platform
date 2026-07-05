'use client'

import { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { KeenIcon } from '@/components/ui/keenicons'
import { useDebounce } from '@/hooks/use-debounce'
import { SEARCH_DEBOUNCE_MS } from '@/hooks/use-debounced-search'

interface PersonnelItem {
  id: string
  firstName: string
  lastName: string
  nationalCode: string
  personnelCode: string
  department: string | null
  status: string
  organization?: { name: string }
}

interface PersonnelSelectorProps {
  value: string
  onChange: (id: string) => void
  error?: string
}

export function PersonnelSelector({ value, onChange, error }: PersonnelSelectorProps) {
  const [search, setSearch] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [results, setResults] = useState<PersonnelItem[]>([])
  const [selected, setSelected] = useState<PersonnelItem | null>(null)
  const [loading, setLoading] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const debouncedSearch = useDebounce(search, SEARCH_DEBOUNCE_MS)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- debounced search effect
    if (debouncedSearch.length < 2) { setResults([]); return }
    setLoading(true)
    fetch(`/api/personnel?search=${encodeURIComponent(debouncedSearch)}&status=ACTIVE&limit=10`)
      .then(r => r.json())
      .then(d => setResults(d?.data?.items ?? []))
      .catch(() => setResults([]))
      .finally(() => setLoading(false))
  }, [debouncedSearch])

  function handleSelect(p: PersonnelItem) {
    setSelected(p)
    onChange(p.id)
    setIsOpen(false)
    setSearch('')
    setResults([])
  }

  function handleClear() {
    setSelected(null)
    onChange('')
    setSearch('')
  }

  if (selected) {
    return (
      <div className={`rounded-lg border p-4 ${error ? 'border-destructive' : 'border-border'}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold shrink-0">
              {selected.firstName[0]}{selected.lastName[0]}
            </div>
            <div className="min-w-0">
              <p className="font-semibold">{selected.firstName} {selected.lastName}</p>
              <p className="text-xs text-muted-foreground">
                کد ملی: {selected.nationalCode} — کد پرسنلی: {selected.personnelCode}
                {selected.department && ` — واحد: ${selected.department}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
            aria-label="حذف انتخاب"
          >
            <KeenIcon icon="cross" className="text-sm" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Input
          type="text"
          placeholder="نام، کد ملی یا کد پرسنلی را جستجو کنید..."
          value={search}
          onChange={e => { setSearch(e.target.value); setIsOpen(true) }}
          onFocus={() => setIsOpen(true)}
          className={error ? 'border-destructive' : ''}
          aria-label="جستجوی پرسنل"
        />
        {loading && (
          <div className="absolute inset-y-0 left-3 flex items-center">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>
      {error && <p className="text-destructive text-xs mt-1">{error}</p>}

      {isOpen && debouncedSearch.length >= 2 && (
        <div className="absolute z-50 top-full mt-1 w-full bg-popover border border-border rounded-lg shadow-lg overflow-auto max-h-60">
          {!loading && results.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground text-sm">
              <KeenIcon icon="search-list" className="text-2xl mb-2 block mx-auto opacity-40" />
              نتیجه‌ای یافت نشد
            </div>
          ) : (
            results.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelect(p)}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-start border-b border-border last:border-0"
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                  {p.firstName[0]}{p.lastName[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm">{p.firstName} {p.lastName}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {p.nationalCode} — {p.personnelCode}
                    {p.department ? ` — ${p.department}` : ''}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
