'use client'

// تب «مصوبه‌ها و تسک‌ها» در صفحه‌ی بازبینی — کارت ۸الف.
//
// Source (جدول): `vendor/metronic/metronic-tailwind-react-concepts/app/crm/
//   tasks/task-list.tsx` — ستون‌های DataGrid، DropdownMenu اقدامات، Badge ی
//   وضعیت.
//
// drift های عمدی:
//  • `tanstack/react-table` ی مرجع با `DataGrid` ی atlas/ui پیچیده است و
//    برای یک جدول کوچک (≤ ۵۰ ردیف) بیش از حد است؛ به‌جای آن یک جدول
//    ساده `<table>` با `<tbody>` استفاده شد و ویرایش درجا با state محلی
//    پیاده شد. اگر نیاز به صفحه‌بندی/مرتب‌سازی باشد DataGrid اضافه می‌شود.
//  • دکمه‌های رد/پذیرش به‌جای DropdownMenu مستقیم نمایش داده می‌شوند
//    چون تعداد اقدامات کم است.
//  • ویرایش متن درجا: کلیک روی متن ⇒ textarea فعال می‌شود.
//  • TASK بدون مسئول یا سررسید ⇒ نشان «پیش‌نویس».
//  • APPROVED/PUSHED ⇒ فقط‌خواندنی (کارت ۹ این وضعیت را مدیریت می‌کند).
import { useCallback, useState } from 'react'
import { JalaliDatePicker } from '@atlas/persian-date'
import {
  Badge,
  Button,
  Card,
  CardContent,
  KeenIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import {
  ITEM_KIND_LABELS,
  ITEM_STATE_LABELS,
  ITEMS_ACCEPT_BTN,
  ITEMS_COL_ACTIONS,
  ITEMS_COL_ASSIGNEE,
  ITEMS_COL_DUE,
  ITEMS_COL_KIND,
  ITEMS_COL_QUOTE,
  ITEMS_COL_STATUS,
  ITEMS_COL_TEXT,
  ITEMS_DRAFT_BADGE,
  ITEMS_EDIT_CANCEL,
  ITEMS_EDIT_PLACEHOLDER,
  ITEMS_EDIT_SAVE,
  ITEMS_EMPTY_MEETING,
  ITEMS_REJECT_BTN,
  ITEMS_SAVE_ERROR,
  ITEMS_STATE_ERROR,
  ITEMS_ASSIGNEE_PLACEHOLDER,
  ITEMS_DUE_PLACEHOLDER,
  formatClock,
  toPersianDigits,
} from '../_review-strings'
import type { AttendeeRow, MeetingItemRow, MeetingItemKindValue } from '../_review-types'

interface Props {
  meetingId: string
  initialItems: MeetingItemRow[]
  attendees: AttendeeRow[]
  /** true when meeting.kind is CLASS_TEACH or CLASS_LEARN — TASK rows are hidden */
  isClass: boolean
  /** true when meeting is APPROVED or PUSHED — all rows read-only */
  readOnly: boolean
  /**
   * Card 8b: called when the user clicks a quote timestamp — the parent
   * (ReviewTabs) switches to the transcript tab and seeks to that position.
   * Optional so existing callers that don't wire it up still compile.
   */
  onSeekRequest?: (ms: number) => void
}

/** Renders a toned badge matching the item state. */
function StateBadge({ state }: { state: MeetingItemRow['state'] }) {
  const variantMap: Record<MeetingItemRow['state'], 'primary' | 'success' | 'destructive' | 'secondary' | 'outline'> = {
    PROPOSED: 'outline',
    EDITED: 'primary',
    REJECTED: 'destructive',
    APPROVED: 'success',
    PUSHED: 'secondary',
  }
  return (
    <Badge variant={variantMap[state]} size="sm">
      {ITEM_STATE_LABELS[state]}
    </Badge>
  )
}

function KindBadge({ kind }: { kind: MeetingItemKindValue }) {
  const v: Record<MeetingItemKindValue, 'primary' | 'secondary' | 'outline'> = {
    DECISION: 'primary',
    TASK: 'outline',
    QUESTION: 'secondary',
  }
  return (
    <Badge variant={v[kind]} size="sm">
      {ITEM_KIND_LABELS[kind]}
    </Badge>
  )
}

function isDraft(item: MeetingItemRow): boolean {
  if (item.kind !== 'TASK') return false
  return !item.assigneeMembershipId || !item.dueDate
}

function isReadOnly(item: MeetingItemRow, globalReadOnly: boolean): boolean {
  return globalReadOnly || item.state === 'APPROVED' || item.state === 'PUSHED'
}

/** Single row — inline editing + accept/reject. */
function ItemRow({
  item: initialItem,
  attendees,
  globalReadOnly,
  onUpdated,
  onSeekRequest,
}: {
  item: MeetingItemRow
  attendees: AttendeeRow[]
  globalReadOnly: boolean
  onUpdated: (updated: MeetingItemRow) => void
  onSeekRequest?: (ms: number) => void
}) {
  const [item, setItem] = useState<MeetingItemRow>(initialItem)
  const [editing, setEditing] = useState(false)
  const [draftText, setDraftText] = useState(item.text)
  const [draftAssignee, setDraftAssignee] = useState<string | null>(item.assigneeMembershipId)
  const [draftDue, setDraftDue] = useState<string | null>(item.dueDate)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ro = isReadOnly(item, globalReadOnly)

  async function patch(payload: Record<string, unknown>): Promise<MeetingItemRow | null> {
    const res = await fetch(`/api/meetings/${item.meetingId}/items/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { message?: string }
      setError(body.message ?? ITEMS_SAVE_ERROR)
      return null
    }
    const data = (await res.json()) as { item: MeetingItemRow }
    return data.item
  }

  async function handleSave() {
    setSaving(true)
    setError(null)
    const payload: Record<string, unknown> = {
      text: draftText,
      assigneeMembershipId: item.kind === 'TASK' ? draftAssignee : undefined,
      dueDate: item.kind === 'TASK' ? draftDue : undefined,
      state: 'EDITED',
    }
    const updated = await patch(payload)
    setSaving(false)
    if (updated) {
      setItem(updated)
      onUpdated(updated)
      setEditing(false)
    }
  }

  async function handleStateChange(state: 'EDITED' | 'REJECTED') {
    setSaving(true)
    setError(null)
    const updated = await patch({ state })
    setSaving(false)
    if (updated) {
      setItem(updated)
      onUpdated(updated)
    }
  }

  const draft = isDraft(item)

  return (
    <tr className="group border-b border-border last:border-b-0 hover:bg-muted/30">
      {/* نوع */}
      <td className="p-2 align-top">
        <KindBadge kind={item.kind} />
        {draft && (
          <Badge variant="warning" size="sm" className="mt-1">
            {ITEMS_DRAFT_BADGE}
          </Badge>
        )}
      </td>

      {/* متن — ویرایش درجا */}
      <td className="p-2 align-top">
        {editing ? (
          <textarea
            className="w-full resize-none rounded border border-input bg-background p-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            rows={3}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={ITEMS_EDIT_PLACEHOLDER}
            autoFocus
          />
        ) : (
          <span
            className={`block text-sm leading-relaxed ${!ro ? 'cursor-pointer hover:underline' : ''}`}
            onClick={() => { if (!ro) { setEditing(true); setDraftText(item.text) } }}
          >
            {item.text}
          </span>
        )}
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </td>

      {/* نقل‌قول + زمان — کلیک روی زمان ⇒ تب متن و seek (کارت ۸ب) */}
      <td className="p-2 align-top">
        <button
          type="button"
          onClick={() => onSeekRequest?.(item.quoteTs)}
          disabled={!onSeekRequest}
          title={onSeekRequest ? 'برو به این لحظه در متن' : undefined}
          className={`block font-mono text-xs tabular-nums transition-colors ${
            onSeekRequest
              ? 'cursor-pointer text-muted-foreground hover:text-primary hover:underline'
              : 'cursor-default text-muted-foreground'
          }`}
          dir="ltr"
        >
          [{formatClock(item.quoteTs)}]
        </button>
        <span className="mt-0.5 block max-w-[200px] truncate text-xs" title={item.quote}>
          {item.quote}
        </span>
      </td>

      {/* مسئول — فقط برای TASK */}
      <td className="p-2 align-top">
        {item.kind === 'TASK' && (
          editing ? (
            <Select
              value={draftAssignee ?? ''}
              onValueChange={(v) => setDraftAssignee(v || null)}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder={ITEMS_ASSIGNEE_PLACEHOLDER} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">{ITEMS_ASSIGNEE_PLACEHOLDER}</SelectItem>
                {attendees
                  .filter((a) => a.membershipId)
                  .map((a) => (
                    <SelectItem key={a.membershipId!} value={a.membershipId!}>
                      {a.fullName}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          ) : (
            <span className="text-sm">
              {item.assigneeMembershipId
                ? (attendees.find((a) => a.membershipId === item.assigneeMembershipId)?.fullName ?? '—')
                : '—'}
            </span>
          )
        )}
      </td>

      {/* سررسید — فقط برای TASK */}
      <td className="p-2 align-top">
        {item.kind === 'TASK' && (
          editing ? (
            <JalaliDatePicker
              value={draftDue ? draftDue.slice(0, 10) : ''}
              onChange={(v) => setDraftDue(v ? `${v}T00:00:00.000Z` : null)}
              placeholder={ITEMS_DUE_PLACEHOLDER}
            />
          ) : (
            <span className="text-sm">
              {item.dueDate
                ? toPersianDigits(item.dueDate.slice(0, 10))
                : '—'}
            </span>
          )
        )}
      </td>

      {/* وضعیت */}
      <td className="p-2 align-top">
        <StateBadge state={item.state} />
      </td>

      {/* عملیات */}
      <td className="p-2 align-top">
        {!ro && (
          <div className="flex flex-wrap gap-1.5">
            {editing ? (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleSave}
                  disabled={saving || !draftText.trim()}
                >
                  {saving ? (
                    <KeenIcon icon="loading" className="animate-spin me-1" />
                  ) : null}
                  {ITEMS_EDIT_SAVE}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditing(false)}
                  disabled={saving}
                >
                  {ITEMS_EDIT_CANCEL}
                </Button>
              </>
            ) : (
              <>
                {item.state !== 'REJECTED' && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleStateChange('REJECTED')}
                    disabled={saving}
                  >
                    <KeenIcon icon="cross-circle" className="me-1 text-destructive" />
                    {ITEMS_REJECT_BTN}
                  </Button>
                )}
                {item.state === 'REJECTED' && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleStateChange('EDITED')}
                    disabled={saving}
                  >
                    <KeenIcon icon="check-circle" className="me-1 text-success" />
                    {ITEMS_ACCEPT_BTN}
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </td>
    </tr>
  )
}

export function ReviewItems({ meetingId, initialItems, attendees, isClass, readOnly, onSeekRequest }: Props) {
  const [items, setItems] = useState<MeetingItemRow[]>(initialItems)

  const handleUpdated = useCallback((updated: MeetingItemRow) => {
    setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)))
  }, [])

  // CLASS meetings hide TASK rows per card spec
  const visibleItems = isClass
    ? items.filter((it) => it.kind !== 'TASK')
    : items

  if (visibleItems.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 pb-4 text-center">
          <p className="text-sm text-muted-foreground">
            {isClass ? 'مصوبه‌ها و پرسش‌ها در این جلسه ثبت نشده.' : ITEMS_EMPTY_MEETING}
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="p-2 font-medium">{ITEMS_COL_KIND}</th>
                <th className="p-2 font-medium">{ITEMS_COL_TEXT}</th>
                <th className="p-2 font-medium">{ITEMS_COL_QUOTE}</th>
                <th className="p-2 font-medium">{ITEMS_COL_ASSIGNEE}</th>
                <th className="p-2 font-medium">{ITEMS_COL_DUE}</th>
                <th className="p-2 font-medium">{ITEMS_COL_STATUS}</th>
                <th className="p-2 font-medium">{ITEMS_COL_ACTIONS}</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  attendees={attendees}
                  globalReadOnly={readOnly}
                  onUpdated={handleUpdated}
                  onSeekRequest={onSeekRequest}
                />
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
