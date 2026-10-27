'use client'

// کارت ۴۵ — **یک** ریل، دو بخش.
//
// Source (پوسته‌ی ستون): vendor/metronic/metronic-tailwind-react-demos/app/components/partials/topbar/chat-sheet.tsx
//   (جعبه‌ی `Input` با آیکن روی `absolute start-…`، `DropdownMenu` ی کنارِ
//   سرتیتر، و فهرستِ اسکرول‌شونده‌ی زیرِ آن‌ها).
// Source (منوی فیلتر): ./rail-filter-menu.tsx — کپیِ زیرمنوی رادیویی
//   `user-dropdown-menu.tsx` خطوط ۱۷۸–۲۲۱.
// Source (ردیف‌ها): ./rail-rows.tsx — کپیِ `conversation-list.tsx` و
//   `session-list.tsx` خطوط ۵۲–۹۴.
//
// 🔴 دو بخش **ادغام نمی‌شوند** (خواسته‌ی صریح سعید): گروه‌بندی و مرتب‌سازی
// داخل هر بخش اعمال می‌شود، نه روی اتحادِ دو فهرست.
// 🔴 بخش «سشن‌های کنسول» فقط با پاسخِ ۲۰۰ و `success:true` رندر می‌شود؛
// ۴۰۴ یا `configured:false` ⇒ اصلاً در DOM نیست (نه خالی، نه قفل، نه پیام).
// این فایل هیچ گیتِ دسترسیِ تازه‌ای نمی‌سازد و هیچ مسیرِ API ای ندارد — فقط
// نتیجه‌ی گیتِ سمت سرور (`lib/console/auth/gate.ts`) را نمی‌شکند.
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { Badge, Button, Input, KeenIcon, ScrollArea } from '@atlas/ui'
import { cn } from '@/lib/utils'
import { toPersianDigits } from '@/app/dashboard/console/strings'
import type { ConsoleSessionRow } from '@/app/dashboard/console/types'
import { chatStrings } from '@/app/dashboard/chat/strings'
import type { ConversationSummary, Station } from '@/app/dashboard/chat/types'
import { conversationToRailItem, sessionRowsToRailItems } from '@/lib/rail/adapt'
import { buildRailGroups, countRailItems, railItemKey } from '@/lib/rail/grouping'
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
}

function SectionHeading({ title, count }: { title: string; count: number }) {
  return (
    <div className="sticky top-0 z-10 flex items-center gap-2 bg-card/95 px-1 pb-1 pt-2 backdrop-blur">
      <p dir="auto" className="text-xs font-semibold text-foreground">
        {title}
      </p>
      <Badge variant="secondary" appearance="light" size="sm" className="font-normal">
        {toPersianDigits(count)}
      </Badge>
    </div>
  )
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

  const { visibility, sessions, stationErrors, loading: loadingSessions, disconnected } = useConsoleSessions()
  const sessionsVisible = visibility === 'visible'

  const conversationItems = useMemo<RailItem[]>(
    () => conversations.map((conversation) => conversationToRailItem(conversation)),
    [conversations],
  )
  const sessionItems = useMemo<RailItem[]>(
    () => (sessionsVisible ? sessionRowsToRailItems(sessions) : []),
    [sessions, sessionsVisible],
  )
  /** ردیفِ خامِ هر سشن، برای رندرِ کاملِ ردیف (وضعیت، `detail`، زمان). */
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

  const conversationGroups = useMemo(() => buildRailGroups(conversationItems, filter), [conversationItems, filter])
  const sessionGroups = useMemo(() => buildRailGroups(sessionItems, filter), [sessionItems, filter])
  const conversationCount = useMemo(() => countRailItems(conversationItems, filter), [conversationItems, filter])
  const sessionCount = useMemo(() => countRailItems(sessionItems, filter), [sessionItems, filter])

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
            const key = `${item.env}:${item.id}`
            const row = sessionRowByKey.get(key)
            if (!row) return null
            return (
              <SessionRow
                key={railItemKey(item)}
                row={row}
                active={selectedSessionKey === key}
                onSelect={() => onSelectSession(row)}
                isAttached={attachedSessionKey !== null && attachedSessionKey === key}
              />
            )
          })}
        </div>
      </div>
    ))

  const searching = filter.search.trim().length > 0
  const showConversationSection = filter.showConversations
  const showSessionSection = sessionsVisible && filter.showSessions

  return (
    <div className="flex h-full min-w-0 flex-col">
      {/* ── سرتیتر ── */}
      <div className="flex items-center justify-between gap-1.5 border-b border-border px-3 py-2.5">
        <p dir="auto" className="min-w-0 truncate text-sm font-medium text-foreground">
          {sessionsVisible ? railStrings.titleWithSessions : railStrings.titleConversationsOnly}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <RailFilterMenu filter={filter} onChange={updateFilter} sessionsVisible={sessionsVisible} />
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

      {/* ── فهرست: دو بخشِ جدا، هر دو داخلِ یک `ScrollArea` ── */}
      {/* ۷۱ ردیف هیچ virtualization ای لازم ندارد و کارت گفته اضافه نشود. */}
      <ScrollArea className="grow" viewportClassName="px-2 pb-3">
        {showConversationSection && (
          <section>
            <SectionHeading title={railStrings.conversationsSection} count={conversationCount} />
            {loadingConversations && conversations.length === 0 && (
              <p className="px-1 py-4 text-center text-xs text-muted-foreground">{chatStrings.loadingConversations}</p>
            )}
            {!loadingConversations && conversationCount === 0 && (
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
            {renderGroups(conversationGroups)}
          </section>
        )}

        {showSessionSection && (
          <section>
            <SectionHeading title={railStrings.sessionsSection} count={sessionCount} />
            {disconnected && (
              <div className="px-1 pb-1" title={railStrings.sessionsDisconnectedTitle}>
                <Badge variant="destructive" appearance="light" size="sm">
                  {railStrings.sessionsDisconnected}
                </Badge>
              </div>
            )}
            {stationErrors.map((row) => (
              <p key={`station-error:${row.station}`} dir="auto" className="px-1 py-0.5 text-[0.6875rem] text-destructive">
                {stationErrorText(row)}
              </p>
            ))}
            {loadingSessions && sessions.length === 0 && (
              <p className="px-1 py-4 text-center text-xs text-muted-foreground">{railStrings.sessionsLoading}</p>
            )}
            {!loadingSessions && sessionCount === 0 && (
              <p dir="auto" className="px-1 py-6 text-center text-xs text-muted-foreground">
                {searching ? railStrings.noSearchResults : railStrings.sessionsEmpty}
              </p>
            )}
            {renderGroups(sessionGroups)}
          </section>
        )}
      </ScrollArea>
    </div>
  )
}
