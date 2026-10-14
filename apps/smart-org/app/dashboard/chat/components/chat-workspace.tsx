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
import { chatErrorMessage, chatStrings } from '../strings'
import {
  isChatApiError,
  type ChatMessageRow,
  type ConversationDetail,
  type ConversationSummary,
  type Station,
} from '../types'
import { Composer } from './composer'
import { ConversationList } from './conversation-list'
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

export function ChatWorkspace({ stationsEndpoint = '/api/chat/stations' }: ChatWorkspaceProps) {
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
  const [pickerOpen, setPickerOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [mobileView, setMobileView] = useState<'list' | 'thread'>('list')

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
      return stations.find((station) => station.id === model)?.label ?? model
    },
    [stations],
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

  // First paint: the list, the stations, and whatever `?c=<id>` asked for.
  // `window.location` rather than `useSearchParams()` on purpose — it needs no
  // Suspense boundary and this page is `force-dynamic` anyway.
  useEffect(() => {
    let alive = true
    const requested = new URLSearchParams(window.location.search).get('c')
    void (async () => {
      const list = await loadConversations()
      if (!alive) return
      const target = requested ?? list[0]?.id ?? null
      if (target) {
        setActiveId(target)
        if (requested) setMobileView('thread')
      }
    })()

    void (async () => {
      try {
        const res = await fetch(stationsEndpoint, { cache: 'no-store' })
        if (!res.ok) return // 404 ⇒ card ۱۸ has not landed; no picker, old flow
        const payload = await res.json().catch(() => null)
        const list = Array.isArray(payload?.stations) ? payload.stations : []
        const valid = list
          .filter((item: unknown): item is Station => {
            if (typeof item !== 'object' || item === null) return false
            const station = item as Record<string, unknown>
            return typeof station.id === 'string' && station.id.length > 0
          })
          .map((station: Station) => ({ id: station.id, label: station.label || station.id }))
        if (alive) setStations(valid)
      } catch {
        // network/parse failure is the same as "no stations": no picker.
      }
    })()

    return () => {
      alive = false
    }
  }, [loadConversations, stationsEndpoint])

  // Switching conversation: load it, and keep the URL in step so a reload (the
  // card's pass criterion) comes back to the same thread.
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
    if (url.searchParams.get('c') !== activeId) {
      url.searchParams.set('c', activeId)
      window.history.replaceState(null, '', url.toString())
    }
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

  const send = useCallback(async () => {
    const text = draft.trim()
    if (!text || !activeId || streamingId || !viewerIsOwner) return

    setDraft('')
    setBanner(null)
    const conversationId = activeId
    const userMessage = localMessage(conversationId, 'USER', text)
    const assistantMessage = localMessage(conversationId, 'ASSISTANT', '')
    setMessages((prev) => [...prev, userMessage, assistantMessage])
    streamingIdRef.current = assistantMessage.id
    setStreamingId(assistantMessage.id)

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
    draft,
    flushDeltas,
    loadConversations,
    loadDetail,
    patchMessage,
    stationLabel,
    streamingId,
    viewerIsOwner,
  ])

  /* ───────────────────── new conversation ───────────────────── */

  const createConversation = useCallback(
    async (station: string | null) => {
      setCreating(true)
      setBanner(null)
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          // `station` only when a picker actually offered one — card ۱۸ reads
          // it, an older build ignores it.
          body: JSON.stringify(station ? { station } : {}),
        })
        const payload = await res.json().catch(() => null)
        if (!res.ok) {
          setBanner(
            isChatApiError(payload) ? chatErrorMessage(payload.error, payload.message) : chatErrorMessage(null),
          )
          return
        }
        const created = payload as { id: string; title: string | null; route: string; model: string | null; createdAt: string }
        const summary: ConversationSummary = {
          id: created.id,
          title: created.title ?? null,
          route: created.route,
          model: created.model ?? null,
          archivedAt: null,
          createdAt: created.createdAt,
          updatedAt: created.createdAt,
        }
        setConversations((prev) => [summary, ...prev])
        setActiveConversation(summary)
        setMessages([])
        setViewerIsOwner(true)
        setPickerOpen(false)
        setActiveId(created.id)
        setMobileView('thread')
      } catch {
        setBanner(chatErrorMessage(null))
      } finally {
        setCreating(false)
      }
    },
    [],
  )

  const onNewClick = useCallback(() => {
    if (stations.length > 0) {
      setPickerOpen((open) => !open)
      return
    }
    void createConversation(null)
  }, [createConversation, stations.length])

  /* ───────────────────────── render ───────────────────────── */

  const headerStation = stationLabel(activeConversation?.model ?? null)
  const streaming = streamingId !== null
  const detailLoading = activeId !== null && loadedDetailId !== activeId
  const paneHeight = 'h-[70svh] lg:h-[calc(100svh-20rem)] lg:min-h-[26rem]'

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
        <Card className={cn('lg:col-span-1', mobileView === 'thread' && 'hidden lg:block')}>
          <CardContent className={cn('p-0', paneHeight)}>
            <ConversationList
              conversations={conversations}
              activeId={activeId}
              loading={loadingList}
              creating={creating}
              stations={stations}
              pickerOpen={pickerOpen}
              onNewClick={onNewClick}
              onPickStation={(station) => void createConversation(station)}
              onCancelPicker={() => setPickerOpen(false)}
              onSelect={(id) => {
                setActiveId(id)
                setMobileView('thread')
              }}
              stationLabel={stationLabel}
            />
          </CardContent>
        </Card>

        <Card className={cn('lg:col-span-2', mobileView === 'list' && 'hidden lg:block')}>
          <CardContent className={cn('flex flex-col p-0', paneHeight)}>
            {!activeId ? (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                <KeenIcon icon="message-text-2" className="mb-3 text-3xl text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">{chatStrings.emptyThreadTitle}</p>
                <p className="mt-1 text-xs text-muted-foreground">{chatStrings.emptyThreadBody}</p>
              </div>
            ) : (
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
