'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { SEARCH_DEBOUNCE_MS } from './use-debounced-search'
import { useDebounce } from './use-debounce'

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
