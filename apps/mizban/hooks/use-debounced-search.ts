// Source: apps/etebar/hooks/use-debounced-search.ts
'use client'

import { useCallback, useState } from 'react'
import { useDebounce } from './use-debounce'

/** Safe delay between keystrokes before triggering a server search. */
export const SEARCH_DEBOUNCE_MS = 400

/**
 * Local input value updates immediately; debounced value is safe for API calls.
 */
export function useDebouncedSearch(initialValue = '', delay = SEARCH_DEBOUNCE_MS) {
  const [search, setSearch] = useState(initialValue)
  const debouncedSearch = useDebounce(search, delay)

  const resetSearch = useCallback(() => setSearch(''), [])

  return { search, debouncedSearch, setSearch, resetSearch }
}
