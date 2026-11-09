'use client'

import { useCallback, useEffect, useState, useRef } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

/** Safe delay between keystrokes before triggering a server search. */
const SEARCH_DEBOUNCE_MS = 400

function useDebounce<T>(value: T, delay = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    // Clear any existing timer
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }

    // Set new timer
    timerRef.current = setTimeout(() => {
      setDebouncedValue(value)
      timerRef.current = null
    }, delay)

    // Cleanup on unmount or value change
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [value, delay])

  return debouncedValue
}

/**
 * Debounced search synced to a URL query param (suppliers / personnel pattern).
 * Input stays responsive; API reads from URL after debounce.
 */
export function useUrlDebouncedSearch(paramName = 'search', delay = SEARCH_DEBOUNCE_MS) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const urlValue = searchParams.get(paramName) ?? ''
  const [search, setSearch] = useState(urlValue)
  const debouncedSearch = useDebounce(search, delay)

  const [prevUrlValue, setPrevUrlValue] = useState(urlValue)
  if (urlValue !== prevUrlValue) {
    setPrevUrlValue(urlValue)
    setSearch(urlValue)
  }

  useEffect(() => {
    const current = searchParams.get(paramName) ?? ''
    if (debouncedSearch === current) return

    const params = new URLSearchParams(searchParams.toString())
    if (debouncedSearch) params.set(paramName, debouncedSearch)
    else params.delete(paramName)
    params.delete('page')
    router.push(`${pathname}?${params.toString()}`)
  }, [debouncedSearch, paramName, pathname, router, searchParams])

  return { search, debouncedSearch, setSearch }
}

/** Update a single URL filter param and reset pagination. */
export function useUrlFilterUpdater() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  return useCallback((key: string, value: string, resetPage = true) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    if (resetPage) params.delete('page')
    router.push(`${pathname}?${params.toString()}`)
  }, [pathname, router, searchParams])
}
