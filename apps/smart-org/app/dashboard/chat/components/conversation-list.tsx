'use client'

// Source: apps/vakil-yar/app/dashboard/chat/components/chat-panel.tsx (the
// `lg:grid-cols-3` conversation column, its button rows and its Persian-digit
// badge). Differences: real data from `GET /api/chat`, no `sampleThreads`, no
// `SampleDataNotice`, no `comingSoonToast`, plus the station picker SMO-M10
// asked for and a station badge per row.
import { Badge, Button, KeenIcon } from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { cn } from '@/lib/utils'
import { chatStrings } from '../strings'
import type { ConversationSummary, Station } from '../types'

export interface ConversationListProps {
  conversations: ConversationSummary[]
  activeId: string | null
  loading: boolean
  creating: boolean
  stations: Station[]
  /** open the picker instead of creating straight away (stations present) */
  pickerOpen: boolean
  onNewClick: () => void
  onPickStation: (stationId: string | null) => void
  onCancelPicker: () => void
  onSelect: (id: string) => void
  stationLabel: (model: string | null) => string | null
}

export function ConversationList({
  conversations,
  activeId,
  loading,
  creating,
  stations,
  pickerOpen,
  onNewClick,
  onPickStation,
  onCancelPicker,
  onSelect,
  stationLabel,
}: ConversationListProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <p className="text-sm font-medium text-foreground">{chatStrings.conversations}</p>
        <Button size="sm" variant="primary" onClick={onNewClick} disabled={creating}>
          <KeenIcon icon="plus" />
          {creating ? chatStrings.newConversationPending : chatStrings.newConversation}
        </Button>
      </div>

      {pickerOpen && stations.length > 0 && (
        <div className="border-b border-border bg-accent/40 px-4 py-3">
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
            <Button size="sm" variant="ghost" disabled={creating} onClick={onCancelPicker}>
              {chatStrings.cancel}
            </Button>
          </div>
        </div>
      )}

      <div className="kt-scrollable-y-auto grow space-y-1 overflow-y-auto p-3">
        {loading && <p className="px-1 py-6 text-center text-xs text-muted-foreground">{chatStrings.loadingConversations}</p>}

        {!loading && conversations.length === 0 && (
          <div className="px-1 py-10 text-center">
            <KeenIcon icon="message-text-2" className="mb-2 text-xl text-muted-foreground" />
            <p className="text-sm text-foreground">{chatStrings.noConversations}</p>
            <p className="mt-1 text-xs text-muted-foreground">{chatStrings.noConversationsHint}</p>
          </div>
        )}

        {conversations.map((conversation) => {
          const label = stationLabel(conversation.model)
          return (
            <button
              key={conversation.id}
              type="button"
              onClick={() => onSelect(conversation.id)}
              className={cn(
                'flex w-full items-start gap-3 rounded-lg border p-3 text-start transition-colors',
                activeId === conversation.id
                  ? 'border-primary bg-primary/5'
                  : 'border-transparent hover:bg-muted/50',
              )}
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <KeenIcon icon="message-text-2" className="text-sm" />
              </div>
              <div className="grow overflow-hidden">
                <p dir="auto" className="truncate text-sm font-medium text-foreground">
                  {conversation.title?.trim() || chatStrings.untitledConversation}
                </p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span className="shrink-0 text-[0.6875rem] text-muted-foreground">
                    {toJalaliDateTime(conversation.updatedAt)}
                  </span>
                  {label && (
                    <Badge variant="secondary" appearance="light" size="sm" className="shrink-0 font-normal">
                      {label}
                    </Badge>
                  )}
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
