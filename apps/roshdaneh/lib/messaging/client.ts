'use client'

import { useEffect, useRef, useState } from 'react'
import { Centrifuge, UnauthorizedError } from 'centrifuge'

export class RequestError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

export async function api<T>(url: string, body?: object, method = body ? 'POST' : 'GET'): Promise<T> {
  const response = await fetch(url, { method, cache: 'no-store', signal: AbortSignal.timeout(12000),
    ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new RequestError(response.status, data?.error || 'دریافت اطلاعات انجام نشد.')
  return data
}

type Config = { enabled: boolean; url: string; token: string; subscriptions: { channel: string; token: string }[] }
export function useLive(refresh: () => void, endpoint = '/api/realtime/token') {
  const callback = useRef(refresh)
  const [state, setState] = useState('در حال اتصال')
  useEffect(() => { callback.current = refresh })
  useEffect(() => {
    let client: Centrifuge | undefined
    let closed = false
    let live = false
    let pending = false
    let timer: ReturnType<typeof setTimeout>
    const sync = () => {
      clearTimeout(timer)
      timer = setTimeout(() => { if (!closed && !document.hidden) callback.current() }, 60)
    }
    const fallback = () => {
      live = false
      if (!closed) setState(navigator.onLine ? 'به‌روزرسانی دوره‌ای' : 'آفلاین')
    }
    let renewal: Promise<Config> | undefined
    const fetchConfig = async () => {
      try { return await api<Config>(endpoint, {}) }
      catch (e) {
        if (e instanceof RequestError && [401, 403, 404].includes(e.status)) throw new UnauthorizedError('Subscription no longer authorized')
        throw e
      }
    }
    // Multiple feed subscriptions usually renew together. Share the authority lookup.
    const config = () => {
      renewal ??= fetchConfig().finally(() => { renewal = undefined })
      return renewal
    }
    const start = async () => {
      if (pending || closed || client) return
      pending = true
      try {
        const c = await config()
        if (closed || !c.enabled) return fallback()
        client = new Centrifuge(c.url, { token: c.token, getToken: async () => (await config()).token })
        client.on('connecting', fallback).on('disconnected', fallback)
        for (const item of c.subscriptions) {
          const sub = client.newSubscription(item.channel, { token: item.token, getToken: async () => {
            const next = (await config()).subscriptions?.find(t => t.channel === item.channel)
            if (!next) throw new UnauthorizedError('Subscription no longer authorized')
            return next.token
          } })
          sub.on('publication', () => {
            if (closed) return
            if (endpoint === '/api/realtime/token') window.dispatchEvent(new Event('notifications:changed'))
            sync()
          }).on('subscribed', () => {
            if (closed) return
            live = true
            setState('متصل')
            sync()
          }).on('unsubscribed', fallback)
          sub.subscribe()
        }
        client.connect()
      } catch { fallback() } finally { pending = false }
    }
    void start()
    let ticks = 0
    const interval = setInterval(() => {
      ticks++
      if (document.hidden || !navigator.onLine) return
      if (!live || ticks % 4 === 0) sync()
      if (!client && ticks % 4 === 0) void start()
    }, 15000)
    window.addEventListener('online', sync)
    window.addEventListener('offline', fallback)
    document.addEventListener('visibilitychange', sync)
    return () => {
      closed = true
      clearTimeout(timer)
      clearInterval(interval)
      client?.disconnect()
      window.removeEventListener('offline', fallback)
      window.removeEventListener('online', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [endpoint])
  return state
}

export const errorText = (e: unknown) => e instanceof RequestError ? e.message : 'ارتباط برقرار نشد. دوباره تلاش کنید.'
