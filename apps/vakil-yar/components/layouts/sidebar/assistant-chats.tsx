'use client'
// Source: apps/smart-org/components/layouts/sidebar/sidebar-chats.tsx
//       ← vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/
//         demo4/components/sidebar-menu-default.tsx (کلاس‌های ستون دوم)
//
// VKL-M11/3c — فهرستِ گفت‌وگوهای دستیار، محتوای ستون دومِ سایدبار روی روت
// دستیار (قاب ستون: `assistant-chats-column.tsx`؛ ستون اول همان سایدبار مشکی
// demo1 است که روی این روت جمع‌شده نشان داده می‌شود).
// کلاس‌ها و چینش همان ستون دوم سازمان هوشمند است: برچسب سرتیتر
// `text-xs font-medium uppercase text-muted-foreground/70`، ردیف `h-8 text-sm`
// با `hover:bg-background hover:text-primary` و حالت انتخاب
// `bg-background text-primary font-medium`، ناحیه‌ی اسکرول `kt-scrollable-y-hover`.
//
// تفاوت‌های عمدی با سازمان هوشمند:
//  1) داده از `/api/assistant/chats` (و `/[id]` برای نام/حذف) می‌آید، نه از
//     `useConsoleSessions`؛ پس نه polling ای هست، نه فیلتر فعال/آرشیو، نه
//     آیکون حالت و نه عدد context. بازخوانی رویدادمحور است:
//     `assistant-chats-store.ts` (صفحه پس از ساخت گفت‌وگو bump می‌کند) + هر
//     تغییرِ `?chat=` (شناسه‌ی تازه هنوز در فهرست نیست).
//  2) هر ردیف منوی «…» دارد (تغییر نام / حذف) — سشن‌های CLI چنین چیزی ندارند.
//     تغییر نام inline است (همان `h-8` ردیف، `border-ring`) تا ارتفاع ردیف‌ها
//     نپرد؛ تغییر نام و حذف هر دو optimistic اند و روی خطا برمی‌گردند (toast).
//  3) دکمه‌ی «گفت‌وگوی تازه» به‌جای `NewSessionButton`: فقط به
//     `/dashboard/assistant` می‌رود. ردیف گفت‌وگو را سرور با اولین پیام می‌سازد
//     (`POST /api/assistant/chats` هست ولی لازم نیست) — پس فهرست هیچ‌وقت ردیف
//     خالی نمی‌گیرد.
//  4) `<bdi>` دور عنوان نگه داشته شد (عنوان‌ها می‌توانند با متن انگلیسی شروع
//     شوند)، ولی آیکون حالت جایش را به `KeenIcon` ی «message-text» داده.
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  KeenIcon,
} from '@atlas/ui'
import { cn } from '@/lib/utils'
import { useAssistantChatsStore } from './assistant-chats-store'

export type ChatRow = {
  id: string
  title: string | null
  createdAt: string
  updatedAt: string
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60_000)
  if (m < 1) return 'همین الان'
  if (m < 60) return `${m} دقیقه پیش`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} ساعت پیش`
  const d = Math.floor(h / 24)
  return `${d} روز پیش`
}

/** مدت انیمیشن بسته‌شدن منوی Radix — اکشنی که ردیف را از درخت می‌برد بعد از آن اجرا می‌شود. */
const MENU_CLOSE_MS = 180

function displayTitle(row: ChatRow): string {
  return row.title?.trim() || 'گفت‌وگوی تازه'
}

function AssistantChatsInner() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const revision = useAssistantChatsStore((s) => s.revision)

  const isAssistantPage = pathname.startsWith('/dashboard/assistant')
  const activeChatId = isAssistantPage ? (searchParams.get('chat') ?? null) : null

  const [chats, setChats] = useState<ChatRow[]>([])
  const [loading, setLoading] = useState(true)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const renameInputRef = useRef<HTMLInputElement>(null)

  // بازخوانی فهرست: با هر bump ی store (گفت‌وگوی تازه از صفحه) و با هر تغییرِ
  // گفت‌وگوی فعال (شناسه‌ی تازه در URL هنوز در فهرست نیست). پرچم `cancelled`
  // جلوی نشستنِ پاسخِ دیرآمده‌ی یک درخواست قدیمی روی داده‌ی تازه را می‌گیرد.
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const r = await fetch('/api/assistant/chats')
        const j = (await r.json()) as { success?: boolean; chats?: ChatRow[] }
        if (!cancelled && j.success) setChats(j.chats ?? [])
      } catch {
        // خطای شبکه در بازخوانی پس‌زمینه — toast نمی‌دهیم
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [revision, activeChatId])

  useEffect(() => {
    if (renamingId) {
      const id = setTimeout(() => renameInputRef.current?.focus(), 50)
      return () => clearTimeout(id)
    }
  }, [renamingId])

  const goNew = useCallback(() => router.push('/dashboard/assistant'), [router])

  async function handleDelete(id: string) {
    const prev = chats
    setChats((cs) => cs.filter((c) => c.id !== id))
    if (activeChatId === id) goNew()
    try {
      const r = await fetch(`/api/assistant/chats/${id}`, { method: 'DELETE' })
      const j = await r.json().catch(() => null)
      if (!r.ok || !j?.success) throw new Error(j?.error || 'حذف نشد')
    } catch (e) {
      setChats(prev)
      toast.error(e instanceof Error ? e.message : 'حذف ممکن نشد')
    }
  }

  async function handleRename(id: string) {
    const title = renameValue.trim()
    setRenamingId(null)
    if (!title) return
    const prev = chats
    setChats((cs) => cs.map((c) => (c.id === id ? { ...c, title } : c)))
    try {
      const r = await fetch(`/api/assistant/chats/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      })
      const j = await r.json().catch(() => null)
      if (!r.ok || !j?.success) throw new Error(j?.error || 'تغییر نام نشد')
    } catch (e) {
      setChats(prev)
      toast.error(e instanceof Error ? e.message : 'تغییر نام ممکن نشد')
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-1 ps-2.5 pe-1 pb-2.5 lg:ps-3.5">
        <p className="text-xs font-medium uppercase text-muted-foreground/70">گفت‌وگوها</p>
        <Button
          size="sm"
          mode="icon"
          variant="ghost"
          className="size-7"
          onClick={goNew}
          title="گفت‌وگوی تازه"
          aria-label="گفت‌وگوی تازه"
        >
          <KeenIcon icon="plus" className="text-sm" />
        </Button>
      </div>

      {/* ناحیه‌ی اسکرول‌پذیر — min-h-0 flex-1 تا والد ارتفاع بدهد */}
      <div className="kt-scrollable-y-hover min-h-0 flex-1 overflow-y-auto pe-1 lg:ps-1">
        {loading && chats.length === 0 && (
          <p className="flex items-center gap-2 px-2.5 py-1.5 text-sm text-muted-foreground">
            <LoaderCircle className="size-3.5 animate-spin" />
            در حال بارگذاری…
          </p>
        )}

        {!loading && chats.length === 0 && (
          <p className="px-2.5 py-1.5 text-sm text-muted-foreground">
            گفت‌وگویی نیست — با + یک گفت‌وگوی تازه شروع کنید
          </p>
        )}

        <div className="space-y-px">
          {chats.map((row) => (
            <div key={row.id} className="group relative flex items-center">
              {/* تغییر نام: ورودی *روی* ردیف می‌نشیند و ردیف unmount نمی‌شود.
                  اگر trigger ی DropdownMenu هم‌زمان با بسته‌شدن منو از درخت
                  برود، Radix دیگر `pointer-events: none` ی <body> را پس
                  نمی‌گیرد و کل صفحه کلیک‌ناپذیر می‌ماند — در تست مرورگر همین
                  شد (کلیک بعدی timeout گرفت). */}
              {renamingId === row.id && (
                <input
                  ref={renameInputRef}
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleRename(row.id)
                    if (e.key === 'Escape') setRenamingId(null)
                  }}
                  onBlur={() => void handleRename(row.id)}
                  className="absolute inset-0 z-1 h-8 w-full rounded-md border border-ring bg-background px-2.5 text-sm outline-none"
                  maxLength={120}
                  dir="auto"
                  aria-label={`نام تازه برای ${displayTitle(row)}`}
                />
              )}
              <button
                type="button"
                onClick={() => router.push(`/dashboard/assistant?chat=${encodeURIComponent(row.id)}`)}
                aria-current={activeChatId === row.id ? 'page' : undefined}
                className={cn(
                  'flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-2.5 text-start text-sm transition-colors',
                  activeChatId === row.id
                    ? 'bg-background font-medium text-primary'
                    : 'text-accent-foreground hover:bg-background hover:text-primary',
                )}
              >
                <KeenIcon icon="message-text" className="shrink-0 text-sm text-muted-foreground/60" />
                <span className="min-w-0 flex-1 truncate">
                  <bdi>{displayTitle(row)}</bdi>
                </span>
                <span className="shrink-0 text-[10px] text-muted-foreground/50 opacity-0 transition-opacity group-hover:opacity-100">
                  {relativeTime(row.updatedAt)}
                </span>
              </button>

              {/* منوی ردیف — در RTL لبه‌ی start همان راست است */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="absolute start-1 flex size-6 items-center justify-center rounded opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100 focus-visible:opacity-100"
                    aria-label={`گزینه‌های ${displayTitle(row)}`}
                  >
                    <KeenIcon icon="dots-vertical" className="text-xs text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" side="bottom">
                  <DropdownMenuItem
                    onClick={() => {
                      setRenamingId(row.id)
                      setRenameValue(row.title?.trim() ?? '')
                    }}
                  >
                    <KeenIcon icon="pencil" className="me-2" />
                    تغییر نام
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    // ردیف با حذفِ optimistic از درخت می‌رود؛ اگر trigger ی منو
                    // هم‌زمان با بسته‌شدن منو unmount شود، Radix پاک‌سازی
                    // `pointer-events: none` ی <body> را از دست می‌دهد. پس
                    // اجرا یک قدم بعد از پایان بسته‌شدن منو:
                    onClick={() => setTimeout(() => void handleDelete(row.id), MENU_CLOSE_MS)}
                  >
                    <KeenIcon icon="trash" className="me-2" />
                    حذف
              </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** `useSearchParams` نیاز به Suspense دارد (همان الگوی سازمان هوشمند). */
export function AssistantChats() {
  return (
    <Suspense fallback={null}>
      <AssistantChatsInner />
    </Suspense>
  )
}
