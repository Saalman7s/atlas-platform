'use client'

import { useLive } from '@/lib/messaging/client'
import { useReauthRequest } from '@/app/reauth-provider'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Bell, ChevronLeft, Check, Trash2, Loader2, UserPlus, UserCheck, UserX, MessageSquare, Trophy } from 'lucide-react'

interface Notification {
  id: string
  type: string
  title: string | null
  body?: string
  snippet?: string | null
  clubId?: string | null
  url?: string
  isRead: boolean
  createdAt: string
}

function notifBody(n: Notification): string {
  return (n.body || n.snippet || '').toString()
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'همین الان'
  if (mins < 60) return `${mins} دقیقه پیش`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} ساعت پیش`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} روز پیش`
  return new Date(dateStr).toLocaleDateString('fa-IR')
}

const clubNotifLabel = (type: string): string | null => {
  if (type === 'club_request') return 'درخواست عضویت جدید'
  if (type === 'club_approved') return 'عضویت تأیید شد'
  if (type === 'club_rejected') return 'درخواست رد شد'
  if (type === 'club_post') return 'پست جدید باشگاه'
  if (type === 'club_challenge') return 'چالش جدید باشگاه'
  return null
}

const typeColor = (type: string) => {
  if (type === 'like') return 'bg-red-500/10 text-red-500'
  if (type === 'comment' || type === 'comment_like') return 'bg-blue-500/10 text-blue-500'
  if (type === 'follow') return 'bg-emerald-500/10 text-emerald-500'
  if (type === 'message') return 'bg-cyan-500/10 text-cyan-500'
  if (type === 'club_request') return 'bg-violet-500/10 text-violet-500'
  if (type === 'club_approved') return 'bg-emerald-500/10 text-emerald-500'
  if (type === 'club_rejected') return 'bg-red-500/10 text-red-500'
  if (type === 'club_post') return 'bg-blue-500/10 text-blue-500'
  if (type === 'club_challenge') return 'bg-amber-500/10 text-amber-500'
  return 'bg-amber-500/10 text-amber-500'
}

export default function NotificationsPage() {
  const privilegedRequest = useReauthRequest()
  const [notifs, setNotifs] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [pushEnabled, setPushEnabled] = useState(false)
  const [pushStatus, setPushStatus] = useState('')
  const [pushTesting, setPushTesting] = useState(false)
  type PushDevice = { id: string; label: string; createdAt: string }
  const [pushDevices, setPushDevices] = useState<PushDevice[] | null>(null)
  type PushJobSummary = { summary: Record<string, number>; recent: Array<{ id: string; status: string; attempts: number; lastError: string | null; host: string; createdAt: string; userId: string }> }
  const [pushJobs, setPushJobs] = useState<PushJobSummary | null>(null)
  type PushReport = { days: number; total: number; sent: number; failed: number; pending: number; processing: number }
  const [pushReport, setPushReport] = useState<PushReport | null>(null)
  type PushPrefs = { enabled?: boolean; quietStart?: string; quietEnd?: string }
  const [pushPrefs, setPushPrefs] = useState<PushPrefs>({ enabled: true })

  useEffect(() => {
    fetch('/api/push/preferences').then((r) => r.ok ? r.json() : null).then((d) => { if (d?.preferences) setPushPrefs(d.preferences) }).catch(() => {})
  }, [])

  async function savePrefs(patch: Partial<PushPrefs>) {
    const next = { ...pushPrefs, ...patch }
    setPushPrefs(next)
    await fetch('/api/push/preferences', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) }).catch(() => {})
  }

  const loadPushDevices = useCallback((signal?: AbortSignal) => fetch('/api/push/subscribe', { signal }).then(async (res) => {
    if (!res.ok) return
    const data = await res.json().catch(() => null)
    if (!signal?.aborted && Array.isArray(data?.devices)) setPushDevices(data.devices)
  }).catch(() => {}), [])

  const urlBase64ToUint8Array = (base64: string) => {
    const padding = '='.repeat((4 - (base64.length % 4)) % 4)
    const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i)
    return bytes
  }

  const enablePush = async () => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      setPushStatus('مرورگر شما از پوش پشتیبانی نمی‌کند.')
      return
    }
    try {
      if (!window.isSecureContext) {
        setPushStatus('پوش فقط روی HTTPS یا localhost کار می‌کند.')
        return
      }
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') {
        setPushStatus('مجوز اعلان داده نشد.')
        return
      }
      const { key } = await fetch('/api/push/public-key').then((r) => r.json())
      if (!key) {
        setPushStatus('کلید پوش روی سرور تنظیم نشده است.')
        return
      }
      const registration = await navigator.serviceWorker.register('/sw.js')
      await navigator.serviceWorker.ready
      const existing = await registration.pushManager.getSubscription()
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key),
        }))
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.error || `subscribe failed (${res.status})`)
      }
      setPushEnabled(true)
      setPushStatus('پوش مرورگر فعال شد.')
      await loadPushDevices()
    } catch (error) {
      console.error('[push] enable failed', error)
      setPushStatus(error instanceof Error ? error.message : 'خطا در فعال‌سازی پوش.')
    }
  }

  const testPush = async () => {
    setPushTesting(true)
    try {
      const res = await fetch('/api/push/test', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setPushStatus(data.error || 'ارسال آزمایشی انجام نشد.')
        return
      }
      setPushStatus(data.sent > 0 ? `پوش آزمایشی به ${data.sent} دستگاه فرستاده شد.` : 'ارسال آزمایشی ناموفق بود.')
      await loadPushDevices()
    } catch {
      setPushStatus('خطا در ارسال آزمایشی.')
    } finally {
      setPushTesting(false)
    }
  }

  const removePushDevice = async (id: string, label: string) => {
    if (!window.confirm(`دستگاه «${label}» از فهرست پوش حذف شود؟`)) return
    try {
      const res = await fetch('/api/push/subscribe', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!res.ok) throw new Error('delete failed')
      await loadPushDevices()
      setPushStatus('دستگاه از فهرست پوش حذف شد.')
    } catch {
      setPushStatus('حذف دستگاه انجام نشد.')
    }
  }

  const disablePush = async () => {
    try {
      const registration = await navigator.serviceWorker.getRegistration()
      const subscription = await registration?.pushManager.getSubscription()
      if (subscription) {
        await fetch('/api/push/subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        }).catch(() => {})
        await subscription.unsubscribe()
      }
      setPushEnabled(false)
      setPushStatus('پوش مرورگر غیرفعال شد.')
      await loadPushDevices()
    } catch {
      setPushStatus('خطا در غیرفعال‌سازی پوش.')
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    void fetch('/api/notifications', { signal }).then(async (res) => {
      if (!res.ok) {
        if (res.status === 401) throw new Error('برای دیدن اعلان‌ها باید وارد شوید')
        throw new Error('خطا در دریافت اعلان‌ها')
      }
      const data = await res.json()
      if (!signal.aborted) { setNotifs(data.notifications ?? []); setError(null) }
    }).catch((error) => {
      if (!signal.aborted) setError(error instanceof Error ? error.message : 'خطا')
    }).finally(() => {
      if (!signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [reload])

  useLive(() => setReload(count => count + 1))

  useEffect(() => {
    const refresh = () => setReload((count) => count + 1)
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void loadPushDevices(controller.signal)
    return () => controller.abort()
  }, [loadPushDevices])

  useEffect(() => {
    fetch('/api/push/jobs').then((r) => r.ok ? r.json() : null).then((d) => { if (d) setPushJobs(d) }).catch(() => {})
    fetch('/api/push/report?days=7').then((r) => r.ok ? r.json() : null).then((d) => { if (d) setPushReport(d) }).catch(() => {})
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker
      .getRegistration()
      .then(async (registration) => {
        const subscription = await registration?.pushManager.getSubscription()
        if (subscription) setPushEnabled(true)
      })
      .catch(() => {})
  }, [])

  const refreshBadge = () => {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('notifications:changed'))
  }

  const markRead = async (id: string) => {
    setNotifs((n) => n.map((x) => (x.id === id ? { ...x, isRead: true } : x)))
    await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }).catch(() => {})
    refreshBadge()
  }

  const markAllRead = async () => {
    setNotifs((n) => n.map((x) => ({ ...x, isRead: true })))
    await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ all: true }) }).catch(() => {})
    refreshBadge()
  }

  const removeAll = async () => {
    if (!window.confirm('همهٔ اعلان‌ها حذف شوند؟ این کار برگشت‌پذیر نیست.')) return
    const previous = notifs
    setNotifs([])
    try {
      const res = await fetch('/api/notifications?all=true', { method: 'DELETE' })
      if (!res.ok) throw new Error('delete all failed')
    } catch {
      setNotifs(previous)
      setError('حذف اعلان‌ها انجام نشد. دوباره تلاش کنید.')
      return
    }
    refreshBadge()
  }

  const remove = async (id: string) => {
    const previous = notifs
    setNotifs((n) => n.filter((x) => x.id !== id))
    try {
      const res = await fetch(`/api/notifications?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('delete failed')
    } catch {
      setNotifs(previous)
      setError('حذف اعلان انجام نشد. دوباره تلاش کنید.')
      return
    }
    refreshBadge()
  }

  const unreadCount = notifs.filter((n) => !n.isRead).length

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">اعلان‌ها</h1>
        {unreadCount > 0 && (
          <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded-full">{unreadCount}</span>
        )}
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {error && (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-red-500 mb-2">{error}</p>
            <Button size="sm" onClick={() => { setError(null); setLoading(true); setReload((count) => count + 1) }}>تلاش مجدد</Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-2 p-4">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-primary" />
            <div className="flex-1">
              <p className="font-bold text-sm">اعلان‌های خارج از اپ</p>
              <p className="text-xs text-muted-foreground">اعلان‌های باشگاه را بیرون از برنامه بگیرید (روی HTTPS یا localhost)</p>
              {pushStatus && <p className="text-xs text-emerald-500 mt-1">{pushStatus}</p>}
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={testPush} disabled={!pushEnabled || pushTesting}>
                {pushTesting ? 'در حال ارسال…' : 'ارسال آزمایشی'}
              </Button>
              <Button size="sm" variant={pushEnabled ? 'secondary' : 'primary'} onClick={pushEnabled ? disablePush : enablePush}>
                {pushEnabled ? 'غیرفعال کردن' : 'فعال‌سازی'}
              </Button>
            </div>
          </div>
          <div className="border-t border-border/60 pt-2 text-xs text-muted-foreground">
            {pushDevices === null ? (
              <p>در حال بررسی دستگاه‌های ثبت‌شده…</p>
            ) : pushDevices.length === 0 ? (
              <p>هیچ دستگاهی برای پوش ثبت نشده است.</p>
            ) : (
              <>
                <p>پوش روی {pushDevices.length} دستگاه برای این حساب فعال است:</p>
                <ul className="mt-1 space-y-0.5">
                  {pushDevices.map((device) => (
                    <li key={device.id} className="flex items-center justify-between gap-2">
                      <span>{device.label}</span>
                      <span className="flex items-center gap-2">
                        <span>{new Date(device.createdAt).toLocaleDateString('fa-IR')}</span>
                        <button
                          onClick={() => removePushDevice(device.id, device.label)}
                          aria-label={`حذف دستگاه ${device.label}`}
                          className="text-muted-foreground hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {pushJobs && (
        <Card>
          <CardContent className="space-y-2 p-4">
            <p className="font-bold text-sm">وضعیت صف پوش (ادمین)</p>
            <p className="text-xs text-muted-foreground">
              {Object.entries(pushJobs.summary).map(([k, v]) => `${k}: ${v}`).join(' · ') || 'خالی'}
            </p>
            <button
              onClick={async () => {
                const res = await privilegedRequest('/api/push/jobs/retry', { method: 'POST' })
                const data = await res.json().catch(() => ({}))
                if (!res.ok) return setPushStatus(data.error || 'تلاش دوبارهٔ ارسال انجام نشد.')
                setPushStatus(`تعداد اعلان‌های آمادهٔ ارسال دوباره ${data.retried ?? 0}`)
                const jobs = await fetch('/api/push/jobs')
                if (jobs.ok) setPushJobs(await jobs.json())
              }}
              className="text-xs text-primary hover:underline"
            >
              تلاش مجدد jobهای شکست‌خورده
            </button>
            {pushJobs.recent.filter((j) => j.status === 'failed').length > 0 && (
              <ul className="text-xs space-y-1 mt-2">
                {pushJobs.recent.filter((j) => j.status === 'failed').slice(0, 5).map((j) => (
                  <li key={j.id} className="text-red-500">
                    {j.host} · {j.attempts} تلاش · {j.lastError || 'بدون خطا'}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {pushReport && (
        <Card>
          <CardContent className="space-y-2 p-4">
            <p className="font-bold text-sm">تحویل پوش (۷ روز اخیر)</p>
            <p className="text-xs text-muted-foreground">
              کل: {pushReport.total} · ارسال‌شده: {pushReport.sent} · شکست: {pushReport.failed} · در انتظار: {pushReport.pending + pushReport.processing}
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-3 p-4">
          <p className="font-bold text-sm">ترجیحات پوش</p>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={pushPrefs.enabled !== false} onChange={(e) => void savePrefs({ enabled: e.target.checked })} />فعال</label>
          <div className="flex flex-wrap gap-3 text-sm">
            <label className="space-y-1">شروع سکوت<input type="time" value={pushPrefs.quietStart ?? ''} onChange={(e) => void savePrefs({ quietStart: e.target.value })} className="h-9 rounded-md border bg-background px-2" /></label>
            <label className="space-y-1">پایان سکوت<input type="time" value={pushPrefs.quietEnd ?? ''} onChange={(e) => void savePrefs({ quietEnd: e.target.value })} className="h-9 rounded-md border bg-background px-2" /></label>
          </div>
        </CardContent>
      </Card>

      {!loading && !error && (
        <>
          {notifs.length > 0 && (
            <div className="flex items-center gap-4">
              {unreadCount > 0 && (
                <button onClick={markAllRead} className="text-sm text-primary">
                  خواندن همه
                </button>
              )}
              <button onClick={removeAll} className="flex items-center gap-1 text-sm text-red-500 hover:text-red-400">
                <Trash2 className="h-4 w-4" />
                حذف همه
              </button>
            </div>
          )}

          <div className="space-y-2">
            {notifs.map((n) => {
              const tabForType = n.type === 'club_request' ? 'members' : n.type === 'club_post' ? 'posts' : n.type === 'club_challenge' ? 'challenges' : null
              const href = n.url ?? (n.clubId
                ? `/dashboard/roshdaneh/clubs/${n.clubId}${tabForType ? `?tab=${tabForType}` : ''}${n.type === 'club_request' ? '&focus=pending' : ''}`
                : null)
              const content = (
                <>
                  <div className="flex items-center gap-2">
                    <p className={`font-bold text-sm ${!n.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {clubNotifLabel(n.type) || n.title || n.type}
                    </p>
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-red-500" />}
                  </div>
                  <p className="text-xs text-muted-foreground">{notifBody(n)}</p>
                  <p className="text-xs text-muted-foreground mt-1">{timeAgo(n.createdAt)}</p>
                </>
              )
              return (
                <Card key={n.id} className={!n.isRead ? 'border-primary/50' : ''}>
                  <CardContent className="flex items-start gap-3 p-4">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${typeColor(n.type)}`}>
                      {n.type === 'club_request' ? (
                        <UserPlus className="h-5 w-5" />
                      ) : n.type === 'club_approved' ? (
                        <UserCheck className="h-5 w-5" />
                      ) : n.type === 'club_rejected' ? (
                        <UserX className="h-5 w-5" />
                      ) : n.type === 'club_post' ? (
                        <MessageSquare className="h-5 w-5" />
                      ) : n.type === 'club_challenge' ? (
                        <Trophy className="h-5 w-5" />
                      ) : (
                        <Bell className="h-5 w-5" />
                      )}
                    </div>
                    {href ? (
                      <Link href={href} className="flex-1 rounded-lg hover:opacity-80">
                        {content}
                      </Link>
                    ) : (
                      <div className="flex-1">{content}</div>
                    )}
                    <div className="flex gap-1">
                      {!n.isRead && (
                        <button onClick={() => markRead(n.id)} className="p-1 text-muted-foreground hover:text-primary">
                          <Check className="h-4 w-4" />
                        </button>
                      )}
                      <button onClick={() => remove(n.id)} className="p-1 text-muted-foreground hover:text-red-500">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
            {notifs.length === 0 && (
              <Card>
                <CardContent className="p-6 text-center text-sm text-muted-foreground">
                  اعلانی وجود ندارد.
                </CardContent>
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  )
}
