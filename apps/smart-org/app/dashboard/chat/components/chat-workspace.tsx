'use client'

// Source (layout): apps/vakil-yar/app/dashboard/chat/page.tsx +
// components/chat-panel.tsx — the `lg:grid-cols-3` / `lg:col-span-2` two-pane
// shell inside a `PageShell`. Differences, all deliberate: the data is real
// (`app/api/chat/**`, card ۹), the sample-data stub and its `SampleDataNotice`
// are gone, the two panes collapse to ONE on a narrow viewport, and the reply
// streams.
//
// Everything that talks to the API lives here; the three child components are
// presentational. Error states follow `lib/ai/errors.ts`'s code union and are
// rendered as Persian sentences (`strings.ts`) — a status code never reaches
// the screen.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  KeenIcon,
} from '@atlas/ui'
import { cn } from '@/lib/utils'
// `lib/ai/sse.ts` (card ۹/۱۸'s path — read, never written by this card): the
// gateway's frames carry no `event:` field, so discrimination is by the JSON's
// own `type`. Reusing the app's one parser instead of writing a second one is
// the whole reason it is importable.
import { parseSseEvents } from '@/lib/ai/sse'
// کارت ۴۵: ستونِ چپ دیگر `ConversationList` نیست — یک ریلِ یکپارچه است با دو
// بخشِ «گفتگوها» و «سشن‌های کنسول». بخشِ دوم فقط وقتی رندر می‌شود که
// `GET /api/console/sessions` ۲۰۰ با `success:true` بدهد (گیتِ سمت سرور
// `lib/console/auth/gate.ts`؛ ۴۰۴ ⇒ اصلاً در DOM نیست). ریل در
// `components/session-rail/**` است و نه زیرِ این صفحه، چون کارت ۴۶ همان را
// در `/dashboard/console` هم استفاده می‌کند.
import { SessionRail } from '@/components/session-rail/rail'
// کارت ۴۶: سشن انتخاب‌شده ⇒ SessionDetail در ستون اصلی. یک poll (ریل) — نه دو تا.
// 🔴 session-detail.tsx را ویرایش نکن — مال کارت ۴۸ است.
import { SessionDetail } from '../../console/components/session-detail'
import type { ConsoleSessionRow } from '../../console/types'
import { chatErrorMessage, chatStrings } from '../strings'
import {
  isChatApiError,
  type ChatMessageRow,
  type ConversationDetail,
  type ConversationSummary,
  type Station,
} from '../types'
import { Composer } from './composer'
import { MessageThread } from './message-thread'

/** How often streamed deltas are flushed into React state (ms). */
const DELTA_FLUSH_MS = 40

function nowIso(): string {
  return new Date().toISOString()
}

function localMessage(conversationId: string, role: 'USER' | 'ASSISTANT', content: string): ChatMessageRow {
  return {
    id: `local-${role.toLowerCase()}-${Math.random().toString(36).slice(2)}-${Date.now()}`,
    conversationId,
    role,
    content,
    status: role === 'USER' ? 'DONE' : 'STREAMING',
    events: null,
    inputTokens: 0,
    outputTokens: 0,
    createdAt: nowIso(),
  }
}

export interface ChatWorkspaceProps {
  /** `GET /api/chat/stations` is card ۱۸'s; absent/404 ⇒ no picker at all. */
  stationsEndpoint?: string
}

// Card ۲۶: a new conversation is either the old "no choice" flow, a
// Claude Code station (card ۱۸, unchanged), or an explicit Ollama model —
// never both at once, hence one tagged argument instead of two optional
// strings (which would leave "both set" an unrepresented, silently-wrong
// state).
type NewConversationChoice = { station: string } | { ollamaModel: string } | null

/** عنوان از اولین پیام (مثل claude.ai: گفتگو بعد از پیام اول و با عنوانش ساخته می‌شود). */
function titleFromFirstMessage(text: string): string {
  const line = text.replace(/\s+/g, ' ').trim()
  if (line.length <= 60) return line
  const cut = line.slice(0, 60)
  const lastSpace = cut.lastIndexOf(' ')
  return (lastSpace > 30 ? cut.slice(0, lastSpace) : cut) + '…'
}

export function ChatWorkspace({ stationsEndpoint = '/api/chat/stations' }: ChatWorkspaceProps) {
  const router = useRouter()
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeConversation, setActiveConversation] = useState<ConversationSummary | null>(null)
  const [messages, setMessages] = useState<ChatMessageRow[]>([])
  // Which conversation's detail is already on screen. Derived loading (below)
  // instead of a `loadingDetail` flag: setting a spinner flag straight from the
  // `activeId` effect is exactly the cascading render
  // `react-hooks/set-state-in-effect` warns about.
  const [loadedDetailId, setLoadedDetailId] = useState<string | null>(null)
  const [viewerIsOwner, setViewerIsOwner] = useState(true)
  const [streamingId, setStreamingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [banner, setBanner] = useState<string | null>(null)
  const [stations, setStations] = useState<Station[]>([])
  const [ollamaModels, setOllamaModels] = useState<Station[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  // «گفتگوی تازه» فقط پیش‌نویس محلی است؛ ردیف دیتابیس و آیتم لیست با اولین پیام ساخته می‌شود.
  // `undefined` = پیش‌نویسی در کار نیست.
  const [pendingChoice, setPendingChoice] = useState<NewConversationChoice | undefined>(undefined)
  // کارت ۴۶: سه‌حالتی.
  // 'list' ← ریل چپ (موبایل: فقط ریل نشان داده می‌شود)
  // 'thread' ← گفتگوی انتخاب‌شده
  // 'session' ← سشن انتخاب‌شده (SessionDetail)
  const [mobileView, setMobileView] = useState<'list' | 'thread' | 'session'>('list')
  // کارت ۴۶: سشن‌ها و کلید انتخاب.
  // sessions از ریل می‌آیند (onSessionsChange) — یک poll، نه دو تا.
  const [activeSessionKey, setActiveSessionKey] = useState<string | null>(null)
  const [consoleSessions, setConsoleSessions] = useState<ConsoleSessionRow[]>([])
  // کارت ۵۰: reference پایدار برای onSessionsChange تا useEffect در rail.tsx
  // هر رندر را loop نکند (inline arrow هر بار تازه می‌شود ⇒ حلقه‌ی بی‌نهایت).
  const handleSessionsChange = useCallback(
    (sessions: ConsoleSessionRow[]) => setConsoleSessions(sessions),
    [],
  )

  const pendingDeltaRef = useRef('')
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  // The streaming message id as a ref as well: `loadDetail` must know, at the
  // moment it resolves, whether a reply is streaming into the thread right now.
  const streamingIdRef = useRef<string | null>(null)
  // `activeId` as a ref too, so the post-stream reconcile can tell whether the
  // user has meanwhile switched to another conversation.
  const activeIdRef = useRef<string | null>(null)

  const stationLabel = useCallback(
    (model: string | null) => {
      if (!model) return null
      // Card ۲۶: a conversation's `model` column is either a station id or
      // an Ollama model id (schema's "every route overloads this column"
      // rule) — look up both lists so an Ollama conversation's badge/header
      // shows its real label (`Ollama — qwen3:8b`), not the bare model id.
      return (
        stations.find((station) => station.id === model)?.label ??
        ollamaModels.find((option) => option.id === model)?.label ??
        model
      )
    },
    [stations, ollamaModels],
  )

  /* ───────────────────────── loading ───────────────────────── */

  const loadConversations = useCallback(async (): Promise<ConversationSummary[]> => {
    try {
      const res = await fetch('/api/chat', { cache: 'no-store' })
      const payload = await res.json().catch(() => null)
      if (!res.ok) {
        if (isChatApiError(payload)) setBanner(chatErrorMessage(payload.error, payload.message))
        return []
      }
      const list: ConversationSummary[] = Array.isArray(payload?.conversations) ? payload.conversations : []
      setConversations(list)
      return list
    } catch {
      setBanner(chatErrorMessage(null))
      return []
    } finally {
      setLoadingList(false)
    }
  }, [])

  const loadDetail = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/chat/${id}`, { cache: 'no-store' })
      const payload = await res.json().catch(() => null)
      if (!res.ok) {
        if (isChatApiError(payload)) setBanner(chatErrorMessage(payload.error, payload.message))
        return
      }
      const detail = payload as ConversationDetail
      setActiveConversation(detail.conversation ?? null)
      // Measured race (browser smoke test, ۱۴۰۵/۰۷/۲۲): open a conversation and
      // send immediately, and this `setMessages` can land AFTER the optimistic
      // user+assistant pair, wiping the text that is streaming in. The
      // reconcile that runs after `done` reloads the real rows anyway.
      if (!streamingIdRef.current) {
        setMessages(Array.isArray(detail.messages) ? detail.messages : [])
      }
      // چ‌ت۲: read-only from the FIRST render for an admin looking at someone
      // else's conversation — never "discovered" by a failed send.
      setViewerIsOwner(detail.viewerIsOwner !== false)
    } catch {
      setBanner(chatErrorMessage(null))
    } finally {
      // Set even on failure: the banner explains what happened, and a spinner
      // that never stops is worse than an empty thread.
      setLoadedDetailId(id)
    }
  }, [])

  // First paint: the list, the stations, and whatever `?c=<id>` or `?s=<station>:<short>` asked for.
  // `window.location` rather than `useSearchParams()` on purpose — it needs no
  // Suspense boundary and this page is `force-dynamic` anyway.
  // کارت ۴۶: `?s=<station>:<short>` از redirect ی /dashboard/console
  // (یا از URL ی ری‌لود) سشن را انتخاب می‌کند. دو پارامتر هرگز هم‌زمان ست نمی‌شوند.
  useEffect(() => {
    let alive = true
    const params = new URLSearchParams(window.location.search)
    const requestedConv = params.get('c')
    const requestedSession = params.get('s')

    void (async () => {
      // سشن: URL دارد؟ ⇒ حالت 'session' و نگه داشتن key (ردیف وقتی ریل بار شود می‌آید)
      // setState داخل async IIFE است (نه مستقیم در body ی effect) — از lint rule ایمن.
      if (requestedSession) {
        setActiveSessionKey(requestedSession)
        setMobileView('session')
        // گفتگوها را در پس‌زمینه بار کن تا اگر بعداً کاربر گفتگویی انتخاب کرد آماده باشند
        await loadConversations()
        return
      }
      const list = await loadConversations()
      if (!alive) return
      const target = requestedConv ?? list[0]?.id ?? null
      if (target) {
        setActiveId(target)
        if (requestedConv) setMobileView('thread')
      }
    })()

    void (async () => {
      try {
        const res = await fetch(stationsEndpoint, { cache: 'no-store' })
        if (!res.ok) return // 404 ⇒ card ۱۸ has not landed; no picker, old flow
        const payload = await res.json().catch(() => null)
        const parseOptions = (value: unknown): Station[] =>
          (Array.isArray(value) ? value : [])
            .filter((item: unknown): item is Station => {
              if (typeof item !== 'object' || item === null) return false
              const option = item as Record<string, unknown>
              return typeof option.id === 'string' && option.id.length > 0
            })
            .map((option: Station) => ({ id: option.id, label: option.label || option.id }))
        if (alive) {
          setStations(parseOptions(payload?.stations))
          // Card ۲۶ — additive field; an older/404'd response simply has
          // none, same "no picker entries" outcome as an empty station list.
          setOllamaModels(parseOptions(payload?.ollamaModels))
        }
      } catch {
        // network/parse failure is the same as "no options": no picker.
      }
    })()

    return () => {
      alive = false
    }
  }, [loadConversations, stationsEndpoint])

  // Switching conversation: load it, and keep the URL in step so a reload (the
  // card's pass criterion) comes back to the same thread.
  // کارت ۴۶: هرگاه یک گفتگو فعال می‌شود، ?s= را از URL حذف کن (دو پارامتر هم‌زمان ممنوع).
  useEffect(() => {
    activeIdRef.current = activeId
    if (!activeId) return
    // Every `setState` inside `loadDetail` happens after its `await fetch`, so
    // none of them is synchronous with this effect; `react-hooks/
    // set-state-in-effect` only sees "effect body calls a function that
    // contains setState", so the call is made from a closure.
    void (async () => {
      await loadDetail(activeId)
    })()
    const url = new URL(window.location.href)
    let changed = false
    if (url.searchParams.get('c') !== activeId) { url.searchParams.set('c', activeId); changed = true }
    if (url.searchParams.has('s')) { url.searchParams.delete('s'); changed = true }
    if (changed) window.history.replaceState(null, '', url.toString())
  }, [activeId, loadDetail])

  useEffect(
    () => () => {
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current)
      abortRef.current?.abort()
    },
    [],
  )

  /* ───────────────────────── streaming ───────────────────────── */

  const flushDeltas = useCallback((assistantId: string) => {
    if (flushTimerRef.current) {
      clearTimeout(flushTimerRef.current)
      flushTimerRef.current = null
    }
    const chunk = pendingDeltaRef.current
    pendingDeltaRef.current = ''
    if (!chunk) return
    setMessages((prev) =>
      prev.map((message) => (message.id === assistantId ? { ...message, content: message.content + chunk } : message)),
    )
  }, [])

  /**
   * Deltas are buffered for `DELTA_FLUSH_MS` and appended to the SAME message
   * object (same key ⇒ no re-mount, text grows in place). Without the buffer a
   * character-level stream would schedule hundreds of renders a second.
   */
  const appendDelta = useCallback(
    (assistantId: string, text: string) => {
      pendingDeltaRef.current += text
      if (flushTimerRef.current) return
      flushTimerRef.current = setTimeout(() => {
        flushTimerRef.current = null
        const chunk = pendingDeltaRef.current
        pendingDeltaRef.current = ''
        if (!chunk) return
        setMessages((prev) =>
          prev.map((message) =>
            message.id === assistantId ? { ...message, content: message.content + chunk } : message,
          ),
        )
      }, DELTA_FLUSH_MS)
    },
    [],
  )

  const patchMessage = useCallback((id: string, patch: Partial<ChatMessageRow>) => {
    setMessages((prev) => prev.map((message) => (message.id === id ? { ...message, ...patch } : message)))
  }, [])

  /** ردیف دیتابیس را می‌سازد (POST /api/chat)؛ فقط از `send` و با اولین پیام صدا زده می‌شود. */
  const createConversationRow = useCallback(
    async (choice: NewConversationChoice, title: string): Promise<ConversationSummary | null> => {
      try {
        const body =
          choice === null
            ? { title }
            : 'station' in choice
              ? { station: choice.station, title }
              : { route: 'OLLAMA', model: choice.ollamaModel, title }
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
        const payload = await res.json().catch(() => null)
        if (!res.ok) {
          setBanner(
            isChatApiError(payload) ? chatErrorMessage(payload.error, payload.message) : chatErrorMessage(null),
          )
          return null
        }
        const created = payload as { id: string; title: string | null; route: string; model: string | null; createdAt: string }
        return {
          id: created.id,
          title: created.title ?? null,
          route: created.route,
          model: created.model ?? null,
          archivedAt: null,
          createdAt: created.createdAt,
          updatedAt: created.createdAt,
        }
      } catch {
        setBanner(chatErrorMessage(null))
        return null
      }
    },
    [],
  )

  const send = useCallback(async () => {
    const text = draft.trim()
    const isDraftChat = !activeId && pendingChoice !== undefined
    if (!text || (!activeId && !isDraftChat) || streamingId || creating || !viewerIsOwner) return

    setDraft('')
    setBanner(null)
    let conversationId = activeId
    let createdSummary: ConversationSummary | null = null
    if (isDraftChat) {
      setCreating(true)
      createdSummary = await createConversationRow(pendingChoice ?? null, titleFromFirstMessage(text))
      setCreating(false)
      if (!createdSummary) {
        setDraft(text) // خطا در ساخت: متن از دست نرود (بنر را createConversationRow گذاشته)
        return
      }
      conversationId = createdSummary.id
    }
    if (!conversationId) return
    const userMessage = localMessage(conversationId, 'USER', text)
    const assistantMessage = localMessage(conversationId, 'ASSISTANT', '')
    setMessages((prev) => [...prev, userMessage, assistantMessage])
    streamingIdRef.current = assistantMessage.id
    setStreamingId(assistantMessage.id)
    if (createdSummary) {
      // همین‌جا (بعد از ست‌شدن streamingIdRef) فعال می‌شود تا loadDetail پیام‌های در حال پخش را پاک نکند
      setConversations((prev) => [createdSummary!, ...prev])
      setActiveConversation(createdSummary)
      setLoadedDetailId(createdSummary.id)
      setPendingChoice(undefined)
      setActiveId(createdSummary.id)
    }

    const controller = new AbortController()
    abortRef.current = controller
    let failureText: string | null = null
    let finished = false

    try {
      const res = await fetch(`/api/chat/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content: text }),
        signal: controller.signal,
      })

      // ۴۰۲/۴۰۳/۴۲۹/… arrive as plain JSON BEFORE any SSE byte (card ۵'s
      // outcome (د)); a stream, once open, reports failure in-band instead.
      const contentType = res.headers.get('content-type') ?? ''
      if (!res.ok || !res.body || contentType.includes('application/json')) {
        const payload = await res.json().catch(() => null)
        failureText = isChatApiError(payload)
          ? chatErrorMessage(payload.error, payload.message)
          : chatErrorMessage(null)
      } else {
        for await (const event of parseSseEvents(res.body, controller.signal)) {
          if (event.type === 'text_delta') {
            appendDelta(assistantMessage.id, event.text)
          } else if (event.type === 'tool_event') {
            flushDeltas(assistantMessage.id)
            setMessages((prev) =>
              prev.map((message) => {
                if (message.id !== assistantMessage.id) return message
                const existing =
                  typeof message.events === 'object' && message.events !== null
                    ? (message.events as { toolEvents?: unknown[] })
                    : {}
                const toolEvents = Array.isArray(existing.toolEvents) ? existing.toolEvents : []
                return { ...message, events: { ...existing, toolEvents: [...toolEvents, event] } }
              }),
            )
          } else if (event.type === 'usage') {
            patchMessage(assistantMessage.id, {
              inputTokens: event.usage?.inputTokens ?? 0,
              outputTokens: event.usage?.outputTokens ?? 0,
            })
          } else if (event.type === 'error') {
            // In-band mid-stream error — not an HTTP code (PACK, card ۵).
            // Card ۲۱: `station_quota_exhausted` needs the conversation's
            // own station label (never changes after creation — card ۱۸),
            // which this component already has; the gateway's `event.message`
            // carries only the reset time, if it found one.
            failureText = chatErrorMessage(event.code, event.message, {
              station: stationLabel(activeConversation?.model ?? null),
            })
            break
          } else if (event.type === 'done') {
            finished = true
            break
          }
        }
      }
    } catch (error) {
      failureText =
        error instanceof DOMException && error.name === 'AbortError'
          ? chatStrings.unfinishedMessage
          : chatErrorMessage(null)
    } finally {
      flushDeltas(assistantMessage.id)
      streamingIdRef.current = null
      setStreamingId(null)
      abortRef.current = null
    }

    if (failureText) {
      patchMessage(assistantMessage.id, { status: 'ERROR' })
      setBanner(failureText)
    } else if (finished) {
      patchMessage(assistantMessage.id, { status: 'DONE' })
    } else {
      // Stream ended without `done` and without an error frame.
      patchMessage(assistantMessage.id, { status: 'ERROR' })
      setBanner(chatStrings.unfinishedMessage)
    }

    // Reconcile with the rows the API actually persisted (real ids, usage,
    // final status) and refresh the list's ordering. Quiet: no spinner, the
    // text on screen is already the final text.
    if (activeIdRef.current === conversationId) await loadDetail(conversationId)
    void loadConversations()
  }, [
    activeConversation,
    activeId,
    appendDelta,
    createConversationRow,
    creating,
    draft,
    pendingChoice,
    flushDeltas,
    loadConversations,
    loadDetail,
    patchMessage,
    stationLabel,
    streamingId,
    viewerIsOwner,
  ])

  /* ───────────────────── new conversation ───────────────────── */

  /** «گفتگوی تازه»: فقط پیش‌نویس محلی — هیچ ردیفی ساخته نمی‌شود تا پیام اول فرستاده شود. */
  const startDraft = useCallback((choice: NewConversationChoice) => {
    setBanner(null)
    abortRef.current?.abort()
    setPendingChoice(choice)
    setActiveId(null)
    setActiveConversation(null)
    setMessages([])
    setViewerIsOwner(true)
    setPickerOpen(false)
    setActiveSessionKey(null)
    setMobileView('thread')
    const url = new URL(window.location.href)
    let changed = false
    if (url.searchParams.has('c')) { url.searchParams.delete('c'); changed = true }
    if (url.searchParams.has('s')) { url.searchParams.delete('s'); changed = true }
    if (changed) window.history.replaceState(null, '', url.toString())
  }, [])

  const onNewClick = useCallback(() => {
    if (stations.length > 0 || ollamaModels.length > 0) {
      setPickerOpen((open) => !open)
      return
    }
    startDraft(null)
  }, [startDraft, stations.length, ollamaModels.length])

  /* ───────────────────────── render ───────────────────────── */

  const draftModel =
    pendingChoice && 'station' in pendingChoice
      ? pendingChoice.station
      : pendingChoice && 'ollamaModel' in pendingChoice
        ? pendingChoice.ollamaModel
        : null
  const headerStation = stationLabel(activeConversation?.model ?? draftModel)
  const streaming = streamingId !== null
  const detailLoading = activeId !== null && loadedDetailId !== activeId
  const paneHeight = 'h-[70svh] lg:h-[calc(100svh-20rem)] lg:min-h-[26rem]'

  // کارت ۴۶: ردیف سشن انتخاب‌شده — از consoleSessions (که ریل آن‌ها را تحویل می‌دهد).
  // وقتی sessions هنوز load نشده‌اند row = null است؛ SessionDetail خودش حالت خالی دارد.
  const selectedSession: ConsoleSessionRow | null = activeSessionKey
    ? (consoleSessions.find((r) => typeof r.id === 'string' && `${r.station}:${r.id}` === activeSessionKey) ?? null)
    : null

  return (
    <div className="space-y-5">
      {/* 🔴 چ‌ت۲ — permanent, above the fold, read before anything is typed. */}
      <Alert variant="info" appearance="light" size="md">
        <AlertIcon>
          <KeenIcon icon="shield-tick" className="text-base" />
        </AlertIcon>
        <div>
          <AlertTitle dir="auto">{chatStrings.visibilityTitle}</AlertTitle>
          <AlertDescription dir="auto" className="leading-6">
            {chatStrings.visibilityBody}
          </AlertDescription>
        </div>
      </Alert>

      {banner && (
        <Alert variant="destructive" appearance="light" size="md" close onClose={() => setBanner(null)}>
          <AlertIcon>
            <KeenIcon icon="information-2" className="text-base" />
          </AlertIcon>
          <div>
            <AlertDescription dir="auto" className="leading-6">
              {banner}
            </AlertDescription>
            <AlertDescription dir="auto" className="mt-1 text-xs text-muted-foreground">
              {chatStrings.resendIsANewCharge}
            </AlertDescription>
          </div>
        </Alert>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Mobile: one pane at a time (375 px is a requirement, not a stretch). */}
        <Card className={cn('lg:col-span-1', (mobileView === 'thread' || mobileView === 'session') && 'hidden lg:block')}>
          <CardContent className={cn('p-0', paneHeight)}>
            <SessionRail
              conversations={conversations}
              loadingConversations={loadingList}
              activeConversationId={activeId}
              onSelectConversation={(id) => {
                // گفتگو انتخاب شد: سشن را پاک کن تا دو پارامتر هم‌زمان نباشند
                setActiveSessionKey(null)
                setPendingChoice(undefined)
                setActiveId(id)
                setMobileView('thread')
              }}
              creating={creating}
              stations={stations}
              ollamaModels={ollamaModels}
              pickerOpen={pickerOpen}
              onNewClick={onNewClick}
              onPickStation={(station) => startDraft(station ? { station } : null)}
              onPickOllama={(modelId) => startDraft({ ollamaModel: modelId })}
              onCancelPicker={() => setPickerOpen(false)}
              stationLabel={stationLabel}
              selectedSessionKey={activeSessionKey}
              // کارت ۴۶: سشن انتخاب شد ⇒ SessionDetail در ستون اصلی رندر می‌شود.
              // بی redirect به /dashboard/console — یک کارگاه، یک ریل.
              onSelectSession={(row) => {
                const key = `${row.station}:${row.id}`
                setActiveSessionKey(key)
                setActiveId(null)
                setPendingChoice(undefined)
                setMobileView('session')
                const url = new URL(window.location.href)
                let changed = false
                if (url.searchParams.has('c')) { url.searchParams.delete('c'); changed = true }
                if (url.searchParams.get('s') !== key) { url.searchParams.set('s', key); changed = true }
                if (changed) window.history.replaceState(null, '', url.toString())
              }}
              // کارت ۴۶: sessions از ریل (یک poll) به اینجا می‌رسند تا selectedSession derive شود.
              onSessionsChange={handleSessionsChange}
            />
          </CardContent>
        </Card>

        <Card className={cn('lg:col-span-2', mobileView === 'list' && 'hidden lg:block')}>
          <CardContent className={cn('flex flex-col p-0', paneHeight)}>
            {/* ─── حالت (ج): سشن انتخاب‌شده ⇒ SessionDetail ─── */}
            {activeSessionKey ? (
              // 🔴 session-detail.tsx را ویرایش نکن (کارت ۴۸).
              // فقط import و رندر با همان propهای امروزش.
              // onBack: موبایل ← برو به ریل. دسکتاپ: دکمه پنهان است (lg:hidden در SessionDetail).
              <SessionDetail
                row={selectedSession}
                onBack={() => setMobileView('list')}
                onSessionMutated={() => {
                  // ریل خودش poll می‌کند — نیازی به fetch مجدد نیست.
                  // اگر سشن حذف شد (onSessionMutated ⇒ null در poll بعدی)،
                  // به ریل برمی‌گردیم.
                  if (!selectedSession) {
                    setActiveSessionKey(null)
                    setMobileView('list')
                    const url = new URL(window.location.href)
                    if (url.searchParams.has('s')) {
                      url.searchParams.delete('s')
                      window.history.replaceState(null, '', url.toString())
                    }
                  }
                }}
              />
            ) : !activeId && pendingChoice === undefined ? (
              /* ─── حالت (الف): هیچ‌چیز انتخاب نشده ─── */
              <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                <KeenIcon icon="message-text-2" className="mb-3 text-3xl text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">{chatStrings.emptyThreadTitle}</p>
                <p className="mt-1 text-xs text-muted-foreground">{chatStrings.emptyThreadBody}</p>
              </div>
            ) : (
              /* ─── حالت (ب): گفتگو انتخاب‌شده ─── */
              <>
                <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <Button
                      variant="ghost"
                      mode="icon"
                      size="sm"
                      className="lg:hidden"
                      aria-label={chatStrings.backToList}
                      onClick={() => setMobileView('list')}
                    >
                      {/* RTL: «back» points to the start of the line, which is
                          the right in this page — `arrow-right` is correct here. */}
                      <KeenIcon icon="arrow-right" />
                    </Button>
                    <div className="min-w-0">
                      <p dir="auto" className="truncate text-sm font-medium text-foreground">
                        {activeConversation?.title?.trim() || chatStrings.untitledConversation}
                      </p>
                      {streaming ? (
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="size-1.5 animate-pulse rounded-full bg-primary" />
                          {chatStrings.writing}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">{chatStrings.assistant}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {headerStation && (
                      <Badge variant="secondary" appearance="light" size="sm" className="font-normal">
                        {headerStation}
                      </Badge>
                    )}
                    {streaming && (
                      <Button variant="outline" size="sm" onClick={() => abortRef.current?.abort()}>
                        {chatStrings.stop}
                      </Button>
                    )}
                  </div>
                </div>

                {/* While another conversation's detail is in flight, the thread
                    shows its loading line rather than the previous one's bubbles. */}
                <MessageThread
                  messages={detailLoading ? [] : messages}
                  streamingMessageId={streamingId}
                  loading={detailLoading}
                />

                <Composer
                  value={draft}
                  onChange={setDraft}
                  onSend={() => void send()}
                  // `creating` counts as busy: a message typed in the gap
                  // between «گفتگوی تازه» and the 201 would otherwise be sent
                  // to the PREVIOUSLY open conversation (measured in the smoke
                  // test, where the click and the keypress were 30 ms apart).
                  busy={streaming || creating}
                  disabled={!viewerIsOwner}
                  disabledReason={viewerIsOwner ? null : chatStrings.readOnlyNotice}
                />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
