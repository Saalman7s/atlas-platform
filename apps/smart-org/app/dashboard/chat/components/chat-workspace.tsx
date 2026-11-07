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
import { useSearchParams } from 'next/navigation'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Button,
  KeenIcon,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  useIsMobile,
} from '@atlas/ui'
import { StepUpDialog } from '../../console/_security/step-up-dialog'
import type { ConsoleVerbClass } from '../../console/_security/hooks'
// `lib/ai/sse.ts` (card ۹/۱۸'s path — read, never written by this card): the
// gateway's frames carry no `event:` field, so discrimination is by the JSON's
// own `type`. Reusing the app's one parser instead of writing a second one is
// the whole reason it is importable.
import { parseSseEvents } from '@/lib/ai/sse'
// تصمیم سعید ۱۴۰۵/۰۸/۱۴: SessionRail به سایدبار رفت (sidebar-chats.tsx).
// داده‌ی سشن‌ها از همان hook مستقیم می‌آیند تا selectedSession بشود.
import { useConsoleSessions } from '@/components/session-rail/use-console-sessions'
// کارت ۴۶: سشن انتخاب‌شده ⇒ SessionChat (chat-sheet-style) در ستون اصلی.
// SMO-M27: SessionDetail جای خود را به SessionChat داد — MessageDialog حذف شد،
// composer در پایین ثابت است، timeline با chat-sheet bubbles نمایش داده می‌شود.
import { SessionChat } from './session-chat'
import type { ConsoleSessionRow } from '../../console/types'
import { chatErrorMessage, chatStrings, consoleBridgeErrorMessage } from '../strings'
import {
  isChatApiError,
  type ChatMessageRow,
  type ConversationDetail,
  type ConversationSummary,
  type Station,
} from '../types'
import { AttachSessionDialog } from './attach-session-dialog'
import { Composer } from './composer'
import { MessageThread } from './message-thread'
// کارت ۵۲: ستون‌بندیِ کارگاه (ریل · رشته · پنلِ کناری). فقط چیدمان — هیچ
// منطقی آنجا نیست و `sidePanel` در این کارت پاس داده نمی‌شود، پس ستونِ سوم
// اصلاً رندر نمی‌شود (م‌۳؛ محتوایش کارِ کارت ۵۳ است).
import { WorkspaceShell } from './workspace-shell'
// کارت ۵۳: پنل کناری کارگاه (محیط / تغییرات).
import { WorkspaceSidePanel, useSidePanelOpen } from './side-panel'
import { sidePanelStrings } from './side-panel/strings'
// SMO-M28: نام سشن انتخاب‌شده ⇒ breadcrumb هدر «گفتگو › <نام سشن>»
import { useChatTitle } from '@/components/layouts/chat-title-context'

/** Mirror of `shouldWakeFirst` from `lib/ai/console-bridge.ts` — pure, no
 * imports needed. Keeps the client bundle clean of server-only code. */
function sessionNeedsWake(row: { state?: string; pid?: number }): boolean {
  return !(row.state === 'working' || typeof row.pid === 'number')
}

type WakeStatus = 'waking' | 'woke' | null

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
  // SMO-M28: نام سشن انتخاب‌شده ⇒ breadcrumb هدر «گفتگو › <نام سشن>»
  const { setChatSessionTitle } = useChatTitle()
  // SMO-M27: useSearchParams replaces window.location.search for reactive ?s= sync.
  // This component must be wrapped in <Suspense> (done in page.tsx).
  const searchParams = useSearchParams()
  const sParam = searchParams.get('s')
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
  // تصمیم سعید ۱۴۰۵/۰۸/۱۴: SessionRail حذف شد — داده مستقیم از hook می‌آید.
  const [activeSessionKey, setActiveSessionKey] = useState<string | null>(null)
  const { sessions: consoleSessions, visibility: consoleVisibility } = useConsoleSessions()
  // کارت ۵۰: آیا کاربر OWNER با دستگاه pin‌شده (visibility=visible ⇒ true).
  const consoleVisible = consoleVisibility === 'visible'
  // کارت ۵۰: دیالوگ اتصال به سشن
  const [attachDialogOpen, setAttachDialogOpen] = useState(false)
  // کارت ۵۰: وضعیت بیدارکردن سشن حین ارسال
  const [wakeStatus, setWakeStatus] = useState<WakeStatus>(null)
  // کارت ۵۰: step-up state for console 403
  const [stepUpVerbClass, setStepUpVerbClass] = useState<ConsoleVerbClass | null>(null)
  // ref for text to retry after step-up (text ref, not state, so it's readable sync)
  const stepUpPendingTextRef = useRef<string | null>(null)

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

  // SMO-M27: ?s= is now handled reactively by useSearchParams (effect below).
  // This initial effect only handles ?c= (conversation) and station enumeration.
  useEffect(() => {
    let alive = true
    const params = new URLSearchParams(window.location.search)
    const requestedConv = params.get('c')
    const hasRequestedSession = !!params.get('s')

    void (async () => {
      const list = await loadConversations()
      if (!alive) return
      // Don't auto-select a conversation when a session is active via ?s=
      if (hasRequestedSession) return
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

  // SMO-M27 — Bug #1 fix: sync activeSessionKey whenever ?s= changes.
  // Fires on mount (initial URL) and on every client-side navigation to a new ?s=.
  // `key={activeSessionKey}` on SessionChat closes the old SSE and starts a new one.
  useEffect(() => {
    setActiveSessionKey(sParam)
    if (sParam) setMobileView('session')
  }, [sParam])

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

  // کارت ۵۰: send می‌تواند یک متن override بگیرد (retry پس از step-up).
  const send = useCallback(async (overrideText?: string) => {
    const text = (overrideText !== undefined ? overrideText : draft).trim()
    const isDraftChat = !activeId && pendingChoice !== undefined
    if (!text || (!activeId && !isDraftChat) || streamingId || creating || !viewerIsOwner) return

    if (!overrideText) setDraft('')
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

    // کارت ۵۰: وضعیت بیدارکردن — فقط برای گفتگوی چسبیده به سشن کنسول
    // کارت ۶۶: کلید سه‌تایی برای پیدا کردن سشن چسبیده
    const sendAttachedStation = activeConversation?.consoleStation ?? null
    const sendAttachedShort = activeConversation?.consoleShortId ?? null
    const sendAttachedInstance = activeConversation?.consoleInstance ?? null
    if (sendAttachedStation && sendAttachedShort) {
      const attachedSession = consoleSessions.find(
        (s) => sessionKey(s.instance, s.station, s.id ?? '') === sessionKey(sendAttachedInstance, sendAttachedStation, sendAttachedShort)
      )
      if (!attachedSession || sessionNeedsWake(attachedSession)) {
        setWakeStatus('waking')
      }
    }

    const controller = new AbortController()
    abortRef.current = controller
    let failureText: string | null = null
    let finished = false
    let firstEventSeen = false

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
        const payload = (await res.json().catch(() => null)) as Record<string, unknown> | null
        // کارت ۵۰ 🔴: 403 + requiresUnlock ⇒ step-up دیالوگ. متن را نگه می‌داریم
        // تا بعد از unlock دوباره بفرستیم.
        if (res.status === 403 && payload?.requiresUnlock === true) {
          // رول‌بک پیام‌های خوش‌بینانه — step-up dialog باز می‌شود
          setMessages((prev) => prev.filter((m) => m.id !== userMessage.id && m.id !== assistantMessage.id))
          setDraft(text)
          streamingIdRef.current = null
          setStreamingId(null)
          abortRef.current = null
          setWakeStatus(null)
          stepUpPendingTextRef.current = text
          setStepUpVerbClass((payload.verbClass as ConsoleVerbClass) ?? 'write')
          return // step-up will retry via handleStepUpUnlocked
        }
        // کارت ۵۰: کدهای خطای bridge کنسول (insufficient_memory با دو عدد، و غیره)
        const code = typeof payload?.error === 'string' ? payload.error : null
        const availableMb = typeof payload?.availableMb === 'number' ? payload.availableMb : null
        const requiredMb = typeof payload?.requiredMb === 'number' ? payload.requiredMb : null
        if (code) {
          const consoleLine = consoleBridgeErrorMessage(code, { availableMb, requiredMb })
          if (consoleLine) {
            failureText = consoleLine
          } else {
            failureText = isChatApiError(payload)
              ? chatErrorMessage(payload.error as string, (payload.message as string | null) ?? null)
              : chatErrorMessage(null)
          }
        } else {
          failureText = isChatApiError(payload)
            ? chatErrorMessage(payload.error as string, (payload.message as string | null) ?? null)
            : chatErrorMessage(null)
        }
      } else {
        for await (const event of parseSseEvents(res.body, controller.signal)) {
          // کارت ۵۰: اولین رویداد ⇒ سشن بیدار شده (یا از اول زنده بود)
          if (!firstEventSeen) {
            firstEventSeen = true
            if (wakeStatus === 'waking') {
              setWakeStatus('woke')
              // نمایش «سشن بیدار شد» کوتاه — بعد از ۲ ثانیه پاک می‌شود
              setTimeout(() => setWakeStatus(null), 2000)
            }
          }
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
            // Card ۵۰: console bridge codes also arrive in-band.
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
      setWakeStatus(null)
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
    consoleSessions,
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
    wakeStatus,
  ])

  // کارت ۵۰: بعد از step-up، دوباره همان پیام را بفرست.
  const handleStepUpUnlocked = useCallback(() => {
    const text = stepUpPendingTextRef.current
    stepUpPendingTextRef.current = null
    setStepUpVerbClass(null)
    if (text) void send(text)
  }, [send])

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
  // کارت ۵۲: ارتفاعِ ثابتِ پنجره‌ها (`h-[70svh] lg:h-[calc(100svh-20rem)]`)
  // برداشته شد — کارگاه تمام‌صفحه است و `WorkspaceShell` ارتفاع را از
  // `app/dashboard/chat/layout.tsx` می‌گیرد.

  // کارت ۶۶: تابع سازنده‌ی کلید سه‌تایی — ردیف بی instance با ''
  function sessionKey(instance: string | null | undefined, station: string, shortId: string): string {
    return `${instance ?? ''}:${station}:${shortId}`
  }

  // کارت ۴۶: ردیف سشن انتخاب‌شده — از consoleSessions (که ریل آن‌ها را تحویل می‌دهد).
  // کارت ۶۶: کلید سه‌تایی `instance:station:shortId`.
  const selectedSession: ConsoleSessionRow | null = activeSessionKey
    ? (consoleSessions.find((r) =>
        typeof r.id === 'string' && sessionKey(r.instance, r.station, r.id) === activeSessionKey
      ) ?? null)
    : null

  // SMO-M28: هر بار که سشن انتخاب‌شده عوض شد، عنوان breadcrumb هدر را به‌روز کن.
  // پاک‌سازی (null) هنگام unmount یا بی‌انتخابی انجام می‌شود.
  // SMO-M36/B: همان زنجیره‌ی جایگزین `session-chat.tsx` (name ⇒ sessionId) تا
  // هدر موبایل و نوار عنوان چت برای سشن بی‌نام هم یک نام نشان دهند.
  const selectedSessionTitle = selectedSession ? (selectedSession.name ?? selectedSession.sessionId ?? null) : null
  useEffect(() => {
    setChatSessionTitle(selectedSessionTitle)
    return () => {
      setChatSessionTitle(null)
    }
  }, [selectedSessionTitle, setChatSessionTitle])

  // کارت ۵۰: اطلاعات سشن چسبیده
  const attachedStation = activeConversation?.consoleStation ?? null
  const attachedShort = activeConversation?.consoleShortId ?? null
  // کارت ۶۶: instance گفتگوی چسبیده — از کارت ۶۹ می‌آید در DB، اینجا mirror کلاینت
  const attachedInstance = activeConversation?.consoleInstance ?? null
  const attachedSessionRow = attachedStation && attachedShort
    ? (consoleSessions.find((s) =>
        sessionKey(s.instance, s.station, s.id ?? '') === sessionKey(attachedInstance, attachedStation, attachedShort)
      ) ?? null)
    : null
  // دکمه فقط برای کسی که سشن می‌بیند (visibility=visible از ریل)
  const showAttachButton = consoleVisible && !!activeId && !activeSessionKey && viewerIsOwner
  // کلید سشن چسبیده برای نمایش indicator در ریل — کارت ۶۶: سه‌تایی
  const attachedSessionKey = attachedStation && attachedShort
    ? sessionKey(attachedInstance, attachedStation, attachedShort)
    : null

  // کارت SMO-M31/11c: پنل کناری دیگر فقط به `attachedSessionRow` (مسیر
  // «گفتگوی چسبیده به سشن» — کارت ۵۰) وابسته نیست — چون در حالتِ امروزیِ
  // انتخاب مستقیم سشن از ریل (`?s=` ⇒ `activeSessionKey`/`selectedSession`)
  // اصلاً هیچ گفتگویی فعال نیست، پس `attachedSessionRow` همیشه null می‌ماند
  // و پنل هرگز رندر نمی‌شد. این دو حالت متقابلاً انحصاری‌اند (کارت ۴۶: `?s=`
  // و `?c=` هم‌زمان ممنوع)، پس ترکیبشان با `??` امن است.
  const sidePanelSessionRow = selectedSession ?? attachedSessionRow

  // کارت ۵۳: حالت پنل کناری (باز/بسته — localStorage)
  const [sidePanelOpen, setSidePanelOpen] = useSidePanelOpen()
  // موبایل: Sheet برای پنل کناری
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false)
  const isMobile = useIsMobile(768)

  // کارت ۵۳/۱۱c: پنل کناری وقتی سشنی چسبیده یا انتخاب‌شده هست و پنل باز است.
  // موبایل (<768): shell ستون سوم را پنهان می‌کند؛ Sheet جای آن را می‌گیرد.
  const sidePanelNode =
    // SMO-M36/D2: بسته ⇒ جمع (ستون آیکونی)، نه حذف — تا دکمه‌ی پهن کردن بماند.
    sidePanelSessionRow && !isMobile ? (
      // کارت ۶۶: کلید سه‌تایی
      <WorkspaceSidePanel
        key={`${sidePanelSessionRow.instance ?? ''}:${sidePanelSessionRow.station}:${sidePanelSessionRow.id}`}
        row={sidePanelSessionRow}
        collapsed={!sidePanelOpen}
        onToggleCollapsed={() => setSidePanelOpen(!sidePanelOpen)}
      />
    ) : undefined

  return (
    <>
      {/* کارت ۵۲: ستون‌بندی در `workspace-shell.tsx` است — اینجا فقط منطق و
          محتوا می‌ماند. موبایل همچنان یک ستون در هر لحظه (`mobileView`). */}
      <WorkspaceShell
        sidePanel={sidePanelNode}
        sidePanelCollapsed={!sidePanelOpen}
        banners={
          <>
            {/* بنر «خصوصی نیست»: تصمیم سعید ۱۴۰۵/۰۸/۱۴ — حذف شد از نمای اصلی */}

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
          </>
        }
        // تصمیم سعید ۱۴۰۵/۰۸/۱۴: ریل گفتگوها به سایدبار اصلی رفت — `rail` prop حذف شد.
      >
        {/* ─── حالت (ج): سشن انتخاب‌شده ⇒ SessionDetail ─── */}
        {activeSessionKey ? (
          // SMO-M27: SessionChat (chat-sheet-style) replaces SessionDetail here.
          // key={activeSessionKey} forces remount when the session changes —
          // this closes the old SSE stream and starts a fresh one for the new session.
          // onBack: موبایل ← برو به ریل. دسکتاپ: دکمه پنهان است (md:hidden در SessionChat).
          <SessionChat
            key={activeSessionKey}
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
        ) : (
          // تصمیم سعید ۱۴۰۵/۰۸/۱۴: حالت (ب) — نمای گفتگو — حذف شد. کاربر از سایدبار «مدیرهای هوشمند» سشن انتخاب می‌کند.
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <KeenIcon icon="cpu" className="mb-3 text-3xl text-muted-foreground" />
            <p className="text-base font-medium text-mono">{chatStrings.emptyThreadTitle}</p>
            <p className="mt-1 text-sm text-secondary-foreground">{chatStrings.emptyThreadBody}</p>
          </div>
        )}
      </WorkspaceShell>

      {/* کارت ۵۳: Sheet موبایل — همان محتوای پنل کناری در یک کشو */}
      {attachedSessionRow && (
        <Sheet open={mobilePanelOpen} onOpenChange={setMobilePanelOpen}>
          <SheetContent side="bottom" className="h-[80svh] p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>{sidePanelStrings.panelTitle}</SheetTitle>
            </SheetHeader>
            <WorkspaceSidePanel
              key={`${attachedSessionRow.instance ?? ''}:${attachedSessionRow.station}:${attachedSessionRow.id}`}
              row={attachedSessionRow}
              onToggleCollapsed={() => setMobilePanelOpen(false)}
            />
          </SheetContent>
        </Sheet>
      )}

      {/* کارت ۵۰: دیالوگ اتصال / جداکردن سشن */}
      {activeId && (
        <AttachSessionDialog
          open={attachDialogOpen}
          onOpenChange={setAttachDialogOpen}
          conversationId={activeId}
          sessions={consoleSessions}
          attachedStation={attachedStation}
          attachedShort={attachedShort}
          onAttached={() => void loadDetail(activeId)}
          onDetached={() => void loadDetail(activeId)}
        />
      )}

      {/* کارت ۵۰: step-up دیالوگ برای 403 requiresUnlock از کنسول bridge */}
      <StepUpDialog
        open={stepUpVerbClass !== null}
        onOpenChange={(next) => {
          if (!next) {
            stepUpPendingTextRef.current = null
            setStepUpVerbClass(null)
          }
        }}
        verbClass={stepUpVerbClass ?? 'write'}
        onUnlocked={handleStepUpUnlocked}
      />
    </>
  )
}
