import { createHash } from 'node:crypto'
import { loadClubScopes, type ClubScope } from '@/bonyad/lib/clubs/access'

type RedisClient = { publish(channel: string, message: string): Promise<unknown>; subscribe(channel: string): Promise<unknown>; on(event: 'message' | 'error', handler: ((channel: string, message: string) => void) | (() => void)): void; quit(): Promise<unknown> }
const redisHost = globalThis as typeof globalThis & { roshdanehAccessRedis?: { publisher: RedisClient; subscriber: RedisClient; started: boolean } }
const invalidationChannel = 'roshdaneh:governance:access'

type Listener = { id: string; send: (version: string) => void }
type Watch = { listeners: Set<Listener>; timer: ReturnType<typeof setInterval>; running: boolean; pending: boolean }
const host = globalThis as typeof globalThis & { roshdanehAccessWatches?: Map<string, Watch> }
const watches = host.roshdanehAccessWatches ??= new Map<string, Watch>()

async function redisBus() {
  if (!process.env.ACCESS_EVENTS_REDIS_URL && !process.env.REDIS_HOST) return null
  if (redisHost.roshdanehAccessRedis) return redisHost.roshdanehAccessRedis
  try {
    const { default: Redis } = await import('ioredis')
    const url = process.env.ACCESS_EVENTS_REDIS_URL
    const hostOptions = { host: process.env.REDIS_HOST ?? 'localhost', port: Number(process.env.REDIS_PORT ?? 6379), password: process.env.REDIS_PASSWORD || undefined }
    const RedisConstructor = Redis as unknown as new (...args: any[]) => RedisClient
    const redisOptions = { maxRetriesPerRequest: 1, retryStrategy: () => null }
    const publisher = url ? new RedisConstructor(url, redisOptions) : new RedisConstructor({ ...hostOptions, ...redisOptions })
    const subscriber = url ? new RedisConstructor(url, redisOptions) : new RedisConstructor({ ...hostOptions, ...redisOptions })
    publisher.on('error', () => {})
    subscriber.on('error', () => {})
    await subscriber.subscribe(invalidationChannel)
    subscriber.on('message', (channel, message) => {
      if (channel !== invalidationChannel) return
      try {
        const { organizationId } = JSON.parse(message) as { organizationId?: unknown }
        if (typeof organizationId === 'string') void refreshAccess(organizationId)
      } catch { /* malformed invalidation is ignored */ }
    })
    redisHost.roshdanehAccessRedis = { publisher, subscriber, started: true }
    return redisHost.roshdanehAccessRedis
  } catch (error) {
    console.error('[governance] redis invalidation unavailable', error instanceof Error ? error.name : 'unknown')
    return null
  }
}

// وضعیت فقط برای تشخیص تغییر است. تصمیم نهایی هر درخواست در سرویس گرفته می‌شود.
export function accessVersion(scope?: ClubScope) {
  const now = new Date()
  const grants = scope?.actor.grants.filter(g => (!g.startsAt || g.startsAt <= now) && (!g.expiresAt || g.expiresAt > now))
    .map(g => JSON.stringify(g)).sort()
  return createHash('sha256').update(JSON.stringify([scope?.organizationId, scope?.userId, scope?.role, scope?.levelTwoVerified, grants])).digest('hex')
}

export async function refreshAccess(organizationId: string) {
  const watch = watches.get(organizationId)
  if (!watch) return
  if (watch.running) { watch.pending = true; return }
  watch.running = true
  try {
    const ids = [...new Set([...watch.listeners].map(listener => listener.id))]
    const versions = new Map((await loadClubScopes(ids, organizationId)).map(s => [s.userId, accessVersion(s)]))
    for (const listener of watch.listeners) {
      if (ids.includes(listener.id)) listener.send(versions.get(listener.id) ?? accessVersion())
    }
  } catch {
    console.error('[governance] refresh failed')
  } finally {
    watch.running = false
    if (watch.pending) { watch.pending = false; void refreshAccess(organizationId) }
  }
}

export async function notifyAccessChanged(organizationId: string) {
  await refreshAccess(organizationId)
  const bus = await redisBus()
  if (bus) await bus.publisher.publish(invalidationChannel, JSON.stringify({ organizationId, at: Date.now() }))
}

export function watchAccess(scope: ClubScope, send: Listener['send']) {
  const org = scope.organizationId
  let watch = watches.get(org)
  if (!watch) {
    // تغییرات نمونه‌های دیگر سرور و پایان اعتبار نیز با یک بررسی گروهی دیده می‌شوند.
    watch = { listeners: new Set(), timer: setInterval(() => void refreshAccess(org), 5000), running: false, pending: false }
    watches.set(org, watch)
  }
  void redisBus()
  const listener = { id: scope.userId, send }
  watch.listeners.add(listener)
  return () => {
    watch.listeners.delete(listener)
    if (!watch.listeners.size) { clearInterval(watch.timer); watches.delete(org) }
  }
}
