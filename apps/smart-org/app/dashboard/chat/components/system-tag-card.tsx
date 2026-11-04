'use client'

/**
 * system-tag-card.tsx — compact, expandable display cards for Claude
 * system-XML tags that arrive verbatim in session transcript messages.
 *
 * Usage:
 *   import { SystemTagsView } from './system-tag-card'
 *   <SystemTagsView text={msg.text} />
 *
 * When the text contains no recognised tags the full text is passed to
 * <Markdown> unchanged.  When recognised tags are found each one becomes
 * a compact card with expandable details; plain-text segments between tags
 * also go through <Markdown>.
 *
 * Tap/click opens/closes the detail panel (works on mobile — no hover).
 */

import { useState } from 'react'
import { KeenIcon } from '@atlas/ui'
import { Markdown } from '../markdown'
import { textDir } from '../text-dir'
import {
  parseSystemTags,
  taskNotificationLabel,
  formatDurationFa,
  agentNameFromSummary,
  type Segment,
  type TaskNotificationFields,
  type CrossSessionMessageFields,
} from '../system-tags'
import { toPersianDigits } from '../strings'

// ── shared detail-panel helpers ───────────────────────────────────────────────

function FieldRow({
  label,
  value,
  mono = false,
}: {
  label: string
  value: string | number | null | undefined
  mono?: boolean
}) {
  if (value == null || value === '') return null
  const str = String(value)
  return (
    <div className="flex gap-2 py-0.5">
      <span className="shrink-0 text-[0.6875rem] text-muted-foreground">{label}:</span>
      {mono ? (
        <code
          dir="ltr"
          className="break-all font-mono text-[0.6875rem] text-foreground"
        >
          {str}
        </code>
      ) : (
        <span
          dir={textDir(str)}
          className="break-words text-[0.6875rem] text-foreground"
        >
          {str}
        </span>
      )}
    </div>
  )
}

/** A thin toggle card wrapping a summary line + collapsible details. */
function CollapsibleCard({
  icon,
  summary,
  badge,
  children,
  variant = 'default',
}: {
  icon: string
  summary: string
  badge?: string
  children: React.ReactNode
  variant?: 'default' | 'error' | 'warning'
}) {
  const [open, setOpen] = useState(false)

  const variantClass =
    variant === 'error'
      ? 'border-destructive/30 bg-destructive/5'
      : variant === 'warning'
        ? 'border-warning/30 bg-warning/5'
        : 'border-border bg-muted/30'

  return (
    <div className={`my-1.5 rounded-md border ${variantClass} text-sm`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2 text-start"
        aria-expanded={open}
      >
        <KeenIcon icon={icon} className="shrink-0 text-base text-muted-foreground" />
        <span
          dir={textDir(summary)}
          className="flex-1 text-[0.8125rem] font-medium text-foreground"
        >
          {summary}
        </span>
        {badge && (
          <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[0.625rem] text-muted-foreground ltr:ml-auto rtl:mr-auto">
            {badge}
          </span>
        )}
        <KeenIcon
          icon={open ? 'up' : 'down'}
          className="shrink-0 text-xs text-muted-foreground"
        />
      </button>
      {open && (
        <div className="border-t border-border px-3 py-2">
          {children}
        </div>
      )}
    </div>
  )
}

// ── task-notification card ────────────────────────────────────────────────────

function statusVariant(
  fields: TaskNotificationFields,
): 'default' | 'error' | 'warning' {
  if (fields.status === 'failed' || fields.summary.includes('failed')) return 'error'
  if (
    fields.status === 'stopped' ||
    fields.summary.includes('turn limit') ||
    fields.summary.includes('stopped at its')
  )
    return 'warning'
  return 'default'
}

function TaskNotificationCard({ fields }: { fields: TaskNotificationFields }) {
  const label = taskNotificationLabel(fields)
  const { usage } = fields
  const durationStr =
    usage.durationMs != null ? formatDurationFa(usage.durationMs) : null
  const toolStr =
    usage.toolUses != null ? toPersianDigits(usage.toolUses) + ' ابزار' : null
  const badge = [durationStr, toolStr].filter(Boolean).join(' · ') || undefined
  const icon =
    statusVariant(fields) === 'error'
      ? 'cross-circle'
      : statusVariant(fields) === 'warning'
        ? 'warning-2'
        : 'check-circle'

  return (
    <CollapsibleCard
      icon={icon}
      summary={label}
      badge={badge}
      variant={statusVariant(fields)}
    >
      <div className="space-y-0.5">
        <FieldRow label="وضعیت" value={fields.status} />
        <FieldRow label="خلاصه" value={fields.summary} />
        {fields.note && (
          <div className="mt-1.5">
            <p className="mb-0.5 text-[0.6875rem] text-muted-foreground">یادداشت:</p>
            <div className="rounded bg-muted/40 px-2 py-1 text-[0.6875rem]">
              <Markdown text={fields.note} />
            </div>
          </div>
        )}
        {fields.result && (
          <div className="mt-1.5">
            <p className="mb-0.5 text-[0.6875rem] text-muted-foreground">نتیجه:</p>
            <div className="max-h-60 overflow-y-auto rounded bg-muted/40 px-2 py-1 text-[0.6875rem]">
              <Markdown text={fields.result} />
            </div>
          </div>
        )}
        {/* usage row */}
        {(usage.subagentTokens != null ||
          usage.toolUses != null ||
          usage.durationMs != null) && (
          <div className="mt-1.5 flex flex-wrap gap-3 rounded bg-muted/40 px-2 py-1">
            {usage.subagentTokens != null && (
              <FieldRow
                label="توکن"
                value={toPersianDigits(usage.subagentTokens)}
              />
            )}
            {usage.toolUses != null && (
              <FieldRow
                label="ابزار"
                value={toPersianDigits(usage.toolUses)}
              />
            )}
            {usage.durationMs != null && (
              <FieldRow label="مدت" value={formatDurationFa(usage.durationMs)} />
            )}
          </div>
        )}
        <FieldRow label="شناسه‌ی کار" value={fields.taskId} mono />
        <FieldRow label="فایل خروجی" value={fields.outputFile} mono />
        <FieldRow label="درخت کار" value={fields.worktree} mono />
      </div>
    </CollapsibleCard>
  )
}

// ── cross-session-message card ────────────────────────────────────────────────

function CrossSessionCard({ fields }: { fields: CrossSessionMessageFields }) {
  const displayName = fields.fromName || fields.from || 'ناشناس'
  const firstLine = fields.body.split('\n').find((l) => l.trim()) ?? ''
  const summary = `پیام از ${displayName}`

  return (
    <CollapsibleCard icon="message-text" summary={summary}>
      {firstLine && (
        <div className="mb-1.5 text-[0.6875rem]">
          <Markdown text={firstLine} />
        </div>
      )}
      {fields.body && (
        <div className="mt-1 rounded bg-muted/40 px-2 py-1 text-[0.6875rem]">
          <Markdown text={fields.body} />
        </div>
      )}
      <div className="mt-1.5 space-y-0.5">
        <FieldRow label="آدرس" value={fields.from} mono />
        <FieldRow label="حالت" value={fields.fromMode} />
      </div>
    </CollapsibleCard>
  )
}

// ── system-reminder card ──────────────────────────────────────────────────────

function SystemReminderCard({ content }: { content: string }) {
  return (
    <CollapsibleCard icon="information-2" summary="یادآوری سیستم">
      {content && (
        <div className="max-h-48 overflow-y-auto text-[0.6875rem]">
          <Markdown text={content} />
        </div>
      )}
    </CollapsibleCard>
  )
}

// ── command card ──────────────────────────────────────────────────────────────

function CommandCard({
  name,
  message,
  args,
  stdout,
}: {
  name: string
  message: string
  args: string
  stdout: string
}) {
  const displayName = name || message || 'دستور'
  return (
    <CollapsibleCard icon="code" summary={`دستور: ${displayName}`}>
      <div className="space-y-0.5">
        <FieldRow label="دستور" value={name} mono />
        <FieldRow label="پیام" value={message} />
        {args && (
          <div className="mt-1">
            <p className="mb-0.5 text-[0.6875rem] text-muted-foreground">آرگومان‌ها:</p>
            <pre
              dir="ltr"
              className="overflow-x-auto rounded bg-muted/40 px-2 py-1 font-mono text-[0.6875rem] text-foreground"
            >
              {args}
            </pre>
          </div>
        )}
        {stdout && (
          <div className="mt-1">
            <p className="mb-0.5 text-[0.6875rem] text-muted-foreground">خروجی:</p>
            <pre
              dir="ltr"
              className="max-h-40 overflow-y-auto overflow-x-auto rounded bg-muted/40 px-2 py-1 font-mono text-[0.6875rem] text-foreground"
            >
              {stdout}
            </pre>
          </div>
        )}
      </div>
    </CollapsibleCard>
  )
}

// ── main view ─────────────────────────────────────────────────────────────────

function SegmentView({ segment }: { segment: Segment }) {
  switch (segment.kind) {
    case 'task-notification':
      return <TaskNotificationCard fields={segment.fields} />
    case 'cross-session-message':
      return <CrossSessionCard fields={segment.fields} />
    case 'system-reminder':
      return <SystemReminderCard content={segment.content} />
    case 'command':
      return (
        <CommandCard
          name={segment.name}
          message={segment.message}
          args={segment.args}
          stdout={segment.stdout}
        />
      )
    case 'text':
    default:
      return <Markdown text={segment.text} />
  }
}

/**
 * Drop-in replacement for `<Markdown text={msg.text} />` in the session
 * transcript.  When the text contains recognised system tags they are
 * rendered as compact, expandable cards; everything else goes through
 * <Markdown> unchanged.
 */
export function SystemTagsView({ text }: { text: string }) {
  // Fast path: if no recognised tags present, skip the parse entirely.
  const hasTag = [
    '<task-notification>',
    '<cross-session-message ',
    '<system-reminder>',
    '<command-name>',
    '<command-message>',
    '<command-args>',
    '<local-command-stdout>',
  ].some((prefix) => text.includes(prefix))

  if (!hasTag) {
    return <Markdown text={text} />
  }

  const segments = parseSystemTags(text)

  // Single-segment plain text: delegate entirely to Markdown.
  if (segments.length === 1 && segments[0]!.kind === 'text') {
    return <Markdown text={segments[0]!.text} />
  }

  return (
    <div className="space-y-0.5">
      {segments.map((seg, i) => (
        <SegmentView key={i} segment={seg} />
      ))}
    </div>
  )
}
