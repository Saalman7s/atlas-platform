'use client'

// سایدبار دوم دستیار (VKL-M11/3b) — فهرست گفت‌وگوها از /api/assistant/chats.
// شکل بصری از apps/smart-org/components/layouts/sidebar/sidebar-chats.tsx گرفته شده؛
// منطق داده مستقل است و فقط APIهای vakil-yar را مصرف می‌کند.
import { useCallback, useEffect, useRef, useState } from 'react'
import { LoaderCircle, MessageSquare } from 'lucide-react'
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

export type ChatRow = {
  id: string
  title: string | null
  createdAt: string
  updatedAt: string
}

type Props = {
  activeChatId: string | null
  onSelect: (id: string) => void
  onNewChat: () => void
  /** هر بار این عدد تغییر کند، فهرست بازخوانی می‌شود */
  refreshKey?: number
  className?: string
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

function displayTitle(row: ChatRow): string {
  return row.title?.trim() || 'گفت‌وگوی تازه'
}

export function ChatSidebar({ activeChatId, onSelect, onNewChat, refreshKey, className }: Props) {
  const [chats, setChats] = useState<ChatRow[]>([])
  const [loading, setLoading] = useState(true)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const renameInputRef = useRef<HTMLInputElement>(null)

  const fetchChats = useCallback(async () => {
    try {
      const r = await fetch('/api/assistant/chats')
      const j = (await r.json()) as { success?: boolean; chats?: ChatRow[] }
      if (j.success) setChats(j.chats ?? [])
    } catch {
      // silent — network error, don't toast on background refresh
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setLoading(true)
    void fetchChats()
  }, [fetchChats, refreshKey])

  // وقتی activeChatId عوض می‌شود (گفت‌وگوی تازه ساخته شد)، فهرست را بازخوانی کن
  useEffect(() => {
    if (activeChatId && !chats.some((c) => c.id === activeChatId)) {
      void fetchChats()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChatId])

  // focus روی input rename
  useEffect(() => {
    if (renamingId) {
      setTimeout(() => renameInputRef.current?.focus(), 50)
    }
  }, [renamingId])

  async function handleDelete(id: string) {
    const prev = chats
    setChats((cs) => cs.filter((c) => c.id !== id))
    // اگر همین گفت‌وگو باز بود، به «گفت‌وگوی تازه» برگرد
    if (activeChatId === id) onNewChat()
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
    <div className={`flex min-h-0 w-60 shrink-0 flex-col border-e border-border bg-muted/20 ${className ?? ''}`}>
      {/* سرتیتر */}
      <div className="flex shrink-0 items-center justify-between gap-1 px-3 py-2.5 border-b border-border">
        <p className="text-xs font-medium uppercase text-muted-foreground/70">گفت‌وگوها</p>
        <Button
          size="sm"
          mode="icon"
          variant="ghost"
          className="size-7"
          onClick={onNewChat}
          title="گفت‌وگوی تازه"
          aria-label="گفت‌وگوی تازه"
        >
          <KeenIcon icon="plus" className="text-sm" />
        </Button>
      </div>

      {/* فهرست */}
      <div className="kt-scrollable-y-hover min-h-0 flex-1 overflow-y-auto py-1">
        {loading && chats.length === 0 && (
          <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-3.5 animate-spin" />
            در حال بارگذاری…
          </div>
        )}

        {!loading && chats.length === 0 && (
          <div className="px-3 py-2 text-sm text-muted-foreground">گفت‌وگویی وجود ندارد</div>
        )}

        <div className="space-y-px px-1">
          {chats.map((row) => (
            <div key={row.id} className="group relative flex items-center">
              {renamingId === row.id ? (
                // ورودی تغییر نام inline
                <input
                  ref={renameInputRef}
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleRename(row.id)
                    if (e.key === 'Escape') setRenamingId(null)
                  }}
                  onBlur={() => void handleRename(row.id)}
                  className="h-8 w-full rounded-md border border-ring bg-background px-2.5 text-sm outline-none"
                  maxLength={120}
                  dir="auto"
                />
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onSelect(row.id)}
                    className={`flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-2.5 text-start text-sm transition-colors ${
                      activeChatId === row.id
                        ? 'bg-background font-medium text-primary'
                        : 'text-accent-foreground hover:bg-background hover:text-primary'
                    }`}
                  >
                    <MessageSquare className="size-3.5 shrink-0 text-muted-foreground/60" />
                    <span className="min-w-0 flex-1 truncate">
                      <bdi>{displayTitle(row)}</bdi>
                    </span>
                    <span className="shrink-0 text-[10px] text-muted-foreground/50 opacity-0 transition-opacity group-hover:opacity-100">
                      {relativeTime(row.updatedAt)}
                    </span>
                  </button>

                  {/* منوی بیشینه */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="absolute start-1 flex size-6 items-center justify-center rounded opacity-0 transition-opacity group-hover:opacity-100 hover:bg-muted"
                        aria-label={`گزینه‌های ${displayTitle(row)}`}
                      >
                        <KeenIcon icon="dots-vertical" className="text-xs text-muted-foreground" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" side="bottom">
                      <DropdownMenuItem
                        onClick={() => {
                          setRenamingId(row.id)
                          setRenameValue(displayTitle(row) === 'گفت‌وگوی تازه' ? '' : (row.title ?? ''))
                        }}
                      >
                        <KeenIcon icon="pencil" className="me-2" />
                        تغییر نام
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => void handleDelete(row.id)}
                      >
                        <KeenIcon icon="trash" className="me-2" />
                        حذف
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
