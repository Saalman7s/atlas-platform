import { useCallback, useEffect, useRef, useState } from 'react'
import { readJson, writeJson } from './storage'

type CachedEnvelope<T> = { data: T; updatedAt: string }

export type CachedResource<T> = {
  data: T | null
  updatedAt: string | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

const CACHE_PREFIX = 'roshdaneh.mobile.cache.v1.'

export function useCachedResource<T>(key: string, loader: () => Promise<T>, enabled: boolean): CachedResource<T> {
  const [data, setData] = useState<T | null>(null)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const loaderRef = useRef(loader)
  loaderRef.current = loader

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const fresh = await loaderRef.current()
      const timestamp = new Date().toISOString()
      setData(fresh)
      setUpdatedAt(timestamp)
      await writeJson(`${CACHE_PREFIX}${key}`, { data: fresh, updatedAt: timestamp } satisfies CachedEnvelope<T>)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'دریافت اطلاعات انجام نشد.')
    } finally {
      setLoading(false)
    }
  }, [key])

  useEffect(() => {
    let active = true
    void (async () => {
      const cached = await readJson<CachedEnvelope<T>>(`${CACHE_PREFIX}${key}`)
      if (active && cached) {
        setData(cached.data)
        setUpdatedAt(cached.updatedAt)
      }
      if (enabled) await refresh()
    })()
    return () => {
      active = false
    }
  }, [enabled, key, refresh])

  return { data, updatedAt, loading, error, refresh }
}
