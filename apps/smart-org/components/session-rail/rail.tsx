'use client'

// کارت ۴۵ — **یک** ریل؛ کارت ۵۱ — **یک فهرست** (تصمیم ۱۱ سعید).
//
// Source (پوسته‌ی ستون): vendor/metronic/metronic-tailwind-react-demos/app/components/partials/topbar/chat-sheet.tsx
//   (جعبه‌ی `Input` با آیکن روی `absolute start-…`، `DropdownMenu` ی کنارِ
//   سرتیتر، و فهرستِ اسکرول‌شونده‌ی زیرِ آن‌ها).
// Source (منوی فیلتر): ./rail-filter-menu.tsx — کپیِ زیرمنوی رادیویی
//   `user-dropdown-menu.tsx` خطوط ۱۷۸–۲۲۱.
// Source (ردیف‌ها): ./rail-rows.tsx — کپیِ `conversation-list.tsx` و
//   `session-list.tsx` خطوط ۵۲–۹۴.
//
// 🔴 تصمیم ۱۱: `conversationItems` و `sessionItems` پیش از `buildRailGroups`
// یکی می‌شوند؛ فیلتر/مرتب‌سازی/گروه‌بندی روی اتحادِ دو فهرست اجرا می‌شود.
// 🔴 سشن‌ها فقط با پاسخِ ۲۰۰ و `success:true` به فهرست اضافه می‌شوند؛
// ۴۰۴ یا `configured:false` ⇒ فهرست فقط گفتگوها، سرتیتر `titleConversationsOnly`.
// این فایل هیچ گیتِ دسترسیِ تازه‌ای نمی‌سازد و هیچ مسیرِ API ای ندارد — فقط
// نتیجه‌ی گیتِ سمت سرور (`lib/console/auth/gate.ts`) را نمی‌شکند.
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { Badge, Button, Input, KeenIcon, ScrollArea } from '@atlas/ui'
import { cn } from '@/lib/utils'
import type { ConsoleSessionRow } from '@/app/dashboard/console/types'
import { chatStrings } from '@/app/dashboard/chat/strings'
import type { ConversationSummary, Station } from '@/app/dashboard/chat/types'
import { conversationToRailItem, sessionRowsToRailItems } from '@/lib/rail/adapt'
import { buildRailGroups, railItemKey } from '@/lib/rail/grouping'
import type { RailFilter, RailGroup, RailItem } from '@/lib/rail/types'
import {
  getRailFilterServerSnapshot,
  getRailFilterSnapshot,
  subscribeRailFilter,
  updateRailFilter,
} from './rail-filter-store'
import { RailFilterMenu } from './rail-filter-menu'
import { ConversationRow, SessionRow } from './rail-rows'
import { railStrings } from './strings'
import { stationErrorText, useConsoleSessions } from './use-console-sessions'
import { NewSessionButton } from '@/app/dashboard/chat/components/new-session/new-session-button'
import type { NewSessionResult } from '@/app/dashboard/chat/components/new-session/hooks'

export interface SessionRailProps {
  /* ── گفتگوها ── */
  conversations: ConversationSummary[]
  loadingConversations: boolean
  activeConversationId: string | null
  onSelectConversation: (id: string) => void

  /* ── «گفتگوی تازه» و انتخابگرِ ایستگاه/مدل (از `conversation-list.tsx`) ── */
  creating: boolean
  stations: Station[]
  ollamaModels: Station[]
  pickerOpen: boolean
  onNewClick: () => void
  onPickStation: (stationId: string | null) => void
  onPickOllama: (modelId: string) => void
  onCancelPicker: () => void
  stationLabel: (model: string | null) => string | null

  /* ── سشن‌ها ── */
  /** `<station>:<short>` ی سشنِ انتخاب‌شده، اگر صفحه‌ی میزبان چنین چیزی دارد. */
  selectedSessionKey?: string | null
  /**
   * کلیکِ ردیفِ سشن. ریل خودش `router.push` نمی‌کند تا کارت ۴۶ بتواند همین
   * ریل را در صفحه‌ی کنسول با یک رفتارِ دیگر (رندرِ `SessionDetail` در جا)
   * استفاده کند — بی تغییرِ این فایل.
   */
  onSelectSession: (row: ConsoleSessionRow) => void
  /**
   * کارت ۴۶: وقتی sessions از hook عوض می‌شود، والد را خبر کن تا بتواند
   * ردیف انتخاب‌شده را derive کند (یک poll، دو صفحه).
   * optional — ریل بدون آن هم کار می‌کند (صفحه‌ی کنسول قدیمی).
   */
  onSessionsChange?: (sessions: ConsoleSessionRow[], stationErrors: ConsoleSessionRow[]) => void
  /**
   * کارت ۵۰ (افزایشی): وقتی visibility ی کنسول عوض می‌شود والد را خبر کن.
   * `true` فقط با پاسخ ۲۰۰ و `success:true` — همان شرط `sessionsVisible` خودِ ریل.
   * optional — ریل بدون آن کار می‌کند.
   */
  onConsoleAvailabilityChange?: (available: boolean) => void
  /**
   * کارت ۵۰ (افزایشی): کلید `<station>:<short>` سشنی که به گفتگوی فعال چسبیده.
   * در ردیف آن سشن یک نشان «متصل» نشان داده می‌شود.
   * optional — ریل بدون آن کار می‌کند.
   */
  attachedSessionKey?: string | null
  /**
   * کارت ۵۷ (افزایشی): بعد از ساختِ موفقِ نوبت تازه (بیدارکردن یا جانشین)
   * به والد خبر بده — مثلاً برای انتخابِ خودکارِ ردیفِ تازه. این دکمه خودش
   * `GET /api/console/roles` را می‌خواند (۴۰۴ ⇒ رندر نمی‌شود)، پس هیچ
   * propی دیگر برای دیدنش لازم نیست. optional — ریل بدون آن هم کار می‌کند.
   */
  onNewSessionCreated?: (result: NewSessionResult) => void
}

function GroupHeading({ label }: { label: string }) {
  if (!label) return null
  return (
    <p dir="auto" className="px-1 pb-0.5 pt-2 text-[0.6875rem] font-medium text-muted-foreground">
      {label}
    </p>
  )
}

export function SessionRail({
  conversations,
  loadingConversations,
  activeConversationId,
  onSelectConversation,
  creating,
  stations,
  ollamaModels,
  pickerOpen,
  onNewClick,
  onPickStation,
  onPickOllama,
  onCancelPicker,
  stationLabel,
  selectedSessionKey = null,
  onSelectSession,
  onSessionsChange,
  onConsoleAvailabilityChange,
  attachedSessionKey = null,
  onNewSessionCreated,
}: SessionRailProps) {
  // حالتِ فیلتر در `localStorage` با کلیدِ `smart-org-rail-filter` می‌ماند؛
  // خواندن/نوشتنش در `./rail-filter-store.ts` است (توضیحِ «چرا
  // useSyncExternalStore» همان‌جا). مقدارِ خراب ⇒ برگشتِ بی‌صدا به پیش‌فرض.
  const filter = useSyncExternalStore(
    subscribeRailFilter,
    getRailFilterSnapshot,
    getRailFilterServerSnapshot,
  )

  const updateFilter = useCallback((patch: Partial<RailFilter>) => {
    updateRailFilter(patch)
  }, [])

  const { visibility, sessions, stationErrors, instances, failedInstances, loading: loadingSessions, disconnected } = useConsoleSessions()
  const sessionsVisible = visibility === 'visible'
  // کارت ۶۶: badge ی نمونه فقط وقتی بیش از یک نمونه در دامنه است.
  const showInstanceBadge = instances.length > 1

  const conversationItems = useMemo<RailItem[]>(
    () => conversations.map((conversation) => conversationToRailItem(conversation)),
    [conversations],
  )
  const sessionItems = useMemo<RailItem[]>(
    () => (sessionsVisible ? sessionRowsToRailItems(sessions) : []),
    [sessions, sessionsVisible],
  )
  /** کارت ۵۱ (تصمیم ۱۱): اتحادِ دو فهرست — فیلتر/گروه‌بندی/مرتب‌سازی روی همین اعمال می‌شود. */
  const allItems = useMemo<RailItem[]>(
    () => [...conversationItems, ...sessionItems],
    [conversationItems, sessionItems],
  )
  /** ردیفِ خامِ هر سشن، برای رندرِ کاملِ ردیف (وضعیت، `detail`، زمان).
   * کلید: `station:shortId` (برای lookup از RailItem که instance ندارد).
   * مقایسه‌ی active/attached با کلید سه‌تایی — از خودِ `row` مشتق می‌شود. */
  const sessionRowByKey = useMemo(() => {
    const map = new Map<string, ConsoleSessionRow>()
    for (const row of sessions) if (typeof row.id === 'string') map.set(`${row.station}:${row.id}`, row)
    return map
  }, [sessions])

  // کارت ۴۶: والد را از تغییرِ sessions خبر کن — یک poll، چند صفحه.
  // `useEffect` بعد از commit ی هر render اجرا می‌شود و reference پایدار `onSessionsChange`
  // مانع از loop می‌شود (dependency array دقیق است).
  useEffect(() => {
    onSessionsChange?.(sessions, stationErrors)
  }, [sessions, stationErrors, onSessionsChange])

  // کارت ۵۰ (افزایشی): visibility ی کنسول را به والد بده.
  useEffect(() => {
    onConsoleAvailabilityChange?.(sessionsVisible)
  }, [sessionsVisible, onConsoleAvailabilityChange])

  const allGroups = useMemo(() => buildRailGroups(allItems, filter), [allItems, filter])

  const renderGroups = (groups: RailGroup[]) =>
    groups.map((group) => (
      <div key={group.key}>
        <GroupHeading label={group.label} />
        <div className="space-y-1">
          {group.items.map((item) => {
            if (item.kind === 'conversation') {
              const conversation = conversations.find((candidate) => candidate.id === item.id)
              if (!conversation) return null
              return (
                <ConversationRow
                  key={railItemKey(item)}
                  conversation={conversation}
                  active={activeConversationId === conversation.id}
                  onSelect={() => onSelectConversation(conversation.id)}
                  stationLabel={stationLabel}
                />
              )
            }
            const lookupKey = `${item.env}:${item.id}`
            const row = sessionRowByKey.get(lookupKey)
            if (!row) return null
            // کارت ۶۶: کلید سه‌تایی `instance:station:shortId` برای active/attached.
            // ردیف بی instance با '' — سرور defaultInstanceKey() را می‌گذارد.
            const tripleKey = `${row.instance ?? ''}:${row.station}:${row.id ?? ''}`
            return (
              <SessionRow
                key={railItemKey(item)}
                row={row}
                active={selectedSessionKey === tripleKey}
                onSelect={() => onSelectSession(row)}
                isAttached={attachedSessionKey !== null && attachedSessionKey === tripleKey}
                showInstance={showInstanceBadge}
              />
            )
          })}
        </div>
      </div>
    ))

  const searching = filter.search.trim().length > 0
  // کارت ۵۱: فهرستِ یک‌پارچه — دو `section` ی جداگانه حذف شد (تصمیم ۱۱).
  const loadingAny = loadingConversations || (sessionsVisible && loadingSessions)

  return (
    <div className="flex h-full min-w-0 flex-col">
      {/* ── سرتیتر ── */}
      <div className="flex items-center justify-between gap-1.5 border-b border-border px-3 py-2.5">
        <p dir="auto" className="min-w-0 truncate text-sm font-medium text-foreground">
          {sessionsVisible ? railStrings.titleWithSessions : railStrings.titleConversationsOnly}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <RailFilterMenu filter={filter} onChange={updateFilter} sessionsVisible={sessionsVisible} />
          {/* کارت ۵۷ — «نوبتِ مدیر»، نه گفتگو؛ دکمه‌ی «گفتگوی تازه»ی پایین
              دست‌نخورده می‌ماند (کارت ۴۵). خودش تصمیم می‌گیرد رندر شود یا نه.
              کارت ۶۶: instances برای انتخاب نمونه در دیالوگ «نوبت تازه». */}
          <NewSessionButton onCreated={onNewSessionCreated} instances={instances} />
          <Button size="sm" variant="primary" onClick={onNewClick} disabled={creating}>
            <KeenIcon icon="plus" />
            {creating ? chatStrings.newConversationPending : chatStrings.newConversation}
          </Button>
        </div>
      </div>

      {/* ── جعبه‌ی جست‌وجو (بالای فهرست، نه در منو) ── */}
      <div className="border-b border-border px-3 py-2">
        <div className="relative">
          {/* 🔴 تله‌ی چیدمانِ Metronic (`reference_metronic_layout_gotchas`):
              `absolute` ی Tailwind روی خودِ `KeenIcon` **کار نمی‌کند** —
              `styles/metronic/keenicons/filled/style.css` روی `.ki-filled`
              ی `position: relative` می‌گذارد و در ترتیبِ لایه‌ها برنده
              می‌شود. سنجیده در مرورگر: `getComputedStyle(i).position`
              با همین کلاس‌ها `relative` برمی‌گشت و آیکن *بالای* جعبه
              می‌نشست. پس عنصرِ موقعیت‌دار یک `span` است، نه آیکن. */}
          <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            <KeenIcon icon="magnifier" className="text-sm" />
          </span>
          <Input
            dir="auto"
            value={filter.search}
            onChange={(event) => updateFilter({ search: event.target.value })}
            placeholder={railStrings.searchPlaceholder}
            className="ps-9 pe-9"
          />
          {searching && (
            <Button
              variant="ghost"
              mode="icon"
              size="sm"
              aria-label={railStrings.searchClear}
              className="absolute end-1 top-1/2 -translate-y-1/2"
              onClick={() => updateFilter({ search: '' })}
            >
              <KeenIcon icon="cross" />
            </Button>
          )}
        </div>
      </div>

      {/* ── انتخابگرِ «گفتگوی تازه» — عیناً از `conversation-list.tsx` ── */}
      {pickerOpen && (stations.length > 0 || ollamaModels.length > 0) && (
        <div className="border-b border-border bg-accent/40 px-3 py-2.5">
          {stations.length > 0 && (
            <>
              <p dir="auto" className="text-xs font-medium text-foreground">
                {chatStrings.chooseStation}
              </p>
              <p dir="auto" className="mt-0.5 text-[0.6875rem] text-muted-foreground">
                {chatStrings.chooseStationHint}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {stations.map((station) => (
                  <Button
                    key={station.id}
                    size="sm"
                    variant="outline"
                    disabled={creating}
                    onClick={() => onPickStation(station.id)}
                  >
                    <KeenIcon icon="technology-4" />
                    {station.label}
                  </Button>
                ))}
              </div>
            </>
          )}

          {ollamaModels.length > 0 && (
            <>
              <p dir="auto" className={cn('text-xs font-medium text-foreground', stations.length > 0 && 'mt-3')}>
                {chatStrings.chooseOllamaModel}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {ollamaModels.map((modelOption) => (
                  <Button
                    key={modelOption.id}
                    size="sm"
                    variant="outline"
                    disabled={creating}
                    onClick={() => onPickOllama(modelOption.id)}
                  >
                    <KeenIcon icon="technology-4" />
                    {modelOption.label}
                  </Button>
                ))}
              </div>
            </>
          )}

          <div className="mt-2.5">
            <Button size="sm" variant="ghost" disabled={creating} onClick={onCancelPicker}>
              {chatStrings.cancel}
            </Button>
          </div>
        </div>
      )}

      {/* ── فهرست یک‌پارچه — کارت ۵۱ (تصمیم ۱۱) ── */}
      {/* ۷۱ ردیف هیچ virtualization ای لازم ندارد و کارت گفته اضافه نشود. */}
      <ScrollArea className="grow" viewportClassName="px-2 pb-3">
        {/* نشانه‌ی قطعِ اتصال و خطاهای ایستگاه — فقط اگر سشن‌ها فعال باشند */}
        {sessionsVisible && disconnected && (
          <div className="px-1 pb-1" title={railStrings.sessionsDisconnectedTitle}>
            <Badge variant="destructive" appearance="light" size="sm">
              {railStrings.sessionsDisconnected}
            </Badge>
          </div>
        )}
        {/* کارت ۶۶: هشدار نمونه‌های بی‌دسترس — یک‌خطی، نه خطای کل صفحه */}
        {sessionsVisible && failedInstances.map((fi) => (
          <p key={`failed-instance:${fi.instance}`} dir="auto" className="px-1 py-0.5 text-[0.6875rem] text-destructive">
            {`کنسول ${fi.instance} در دسترس نیست`}
          </p>
        ))}
        {sessionsVisible && stationErrors.map((row) => (
          <p key={`station-error:${row.station}`} dir="auto" className="px-1 py-0.5 text-[0.6875rem] text-destructive">
            {stationErrorText(row)}
          </p>
        ))}

        {/* بارگیری */}
        {loadingAny && allItems.length === 0 && (
          <p className="px-1 py-4 text-center text-xs text-muted-foreground">{chatStrings.loadingConversations}</p>
        )}

        {/* خالی — بی‌نتیجه‌ی جست‌وجو یا هیچ گفتگو/سشنی */}
        {!loadingAny && allGroups.length === 0 && (
          <div className="px-1 py-6 text-center">
            <p dir="auto" className="text-xs text-muted-foreground">
              {searching ? railStrings.noSearchResults : chatStrings.noConversations}
            </p>
            {!searching && (
              <p dir="auto" className="mt-1 text-[0.6875rem] text-muted-foreground">
                {chatStrings.noConversationsHint}
              </p>
            )}
          </div>
        )}

        {renderGroups(allGroups)}
      </ScrollArea>
    </div>
  )
}
