import { createHash } from 'node:crypto'
import { loadClubScopes, type ClubScope } from '@/bonyad/lib/clubs/access'

type Listener = { id: string; send: (version: string) => void }
type Watch = { listeners: Set<Listener>; timer: ReturnType<typeof setInterval>; running: boolean; pending: boolean }
const host = globalThis as typeof globalThis & { roshdanehAccessWatches?: Map<string, Watch> }
const watches = host.roshdanehAccessWatches ??= new Map<string, Watch>()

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

export function watchAccess(scope: ClubScope, send: Listener['send']) {
  const org = scope.organizationId
  let watch = watches.get(org)
  if (!watch) {
    // تغییرات نمونه‌های دیگر سرور و پایان اعتبار نیز با یک بررسی گروهی دیده می‌شوند.
    watch = { listeners: new Set(), timer: setInterval(() => void refreshAccess(org), 5000), running: false, pending: false }
    watches.set(org, watch)
  }
  const listener = { id: scope.userId, send }
  watch.listeners.add(listener)
  return () => {
    watch.listeners.delete(listener)
    if (!watch.listeners.size) { clearInterval(watch.timer); watches.delete(org) }
  }
}
