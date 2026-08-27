// Source: apps/etebar/hooks/use-debounced-search.ts + apps/etebar/hooks/use-debounce.ts (تجمیع‌شده، چون apps/bazaar/hooks هنوز ساخته نشده)
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const SEARCH_DEBOUNCE_MS = 400

/**
 * مقدار محلی ورودی بی‌درنگ آپدیت می‌شود؛ مقدار debounce‌شده برای کوئری سرور امن است.
 */
export function useDebouncedSearch(initialValue = '', delay = SEARCH_DEBOUNCE_MS) {
  const [search, setSearch] = useState(initialValue)
  const [debouncedSearch, setDebouncedSearch] = useState(initialValue)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setDebouncedSearch(search), delay)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [search, delay])

  const resetSearch = useCallback(() => {
    setSearch('')
    setDebouncedSearch('')
  }, [])

  return { search, debouncedSearch, setSearch, resetSearch }
}
