/**
 * Pure helper: maps the last timeline line to a user-facing activity label.
 * Card SMO-M35/C.
 *
 * Rules:
 *   working + detail starts with "Running " (or is non-empty English-only)
 *     → kind:'tools', generic "در حال اجرای دستورات…"  (never show raw detail)
 *   working + empty detail
 *     → kind:'thinking', "در حال بررسی…"
 *   working + detail contains Persian
 *     → kind:'note', the detail text (truncated to ~80 chars; full text in fullLabel)
 *   blocked / done
 *     → kind:'blocked'|'done', localised label via caller-supplied strings
 *
 * The Persian detection regex is copied from status-placeholder.ts; it stays
 * local so each file is independently checkable without cross-imports.
 */

const PERSIAN_RE = /[؀-ۿ]/
/** "Running " prefix written by session-console for shell/tool invocations. */
const RUNNING_PREFIX = 'Running '

export type ActivityKind = 'tools' | 'thinking' | 'note' | 'blocked' | 'done'

export interface ActivityStatus {
  kind: ActivityKind
  /** Display label — already localised, safe to render directly. */
  label: string
  /** Full label for the `title` attribute when `label` is a truncation. */
  fullLabel?: string
}

export interface ActivityStrings {
  tools: string
  thinking: string
  blocked: string
  done: string
}

/**
 * Derives a user-facing activity status from a single timeline line.
 * Pure function — no side effects, no React, testable in a check script.
 *
 * @param line  - The last ConsoleTimelineLine (only `state` and `detail` are read).
 * @param s     - Localised label strings (injected so this file has no import of strings.ts).
 */
export function activityStatus(
  line: { state?: string; detail?: string },
  s: ActivityStrings,
): ActivityStatus {
  if (line.state === 'working') {
    const detail = (line.detail ?? '').trim()

    // Empty detail — the agent is thinking / deciding next step.
    if (!detail) {
      return { kind: 'thinking', label: s.thinking }
    }

    // "Running …" prefix or no Persian characters → tool execution.
    // The raw English command text must NOT be shown to the user.
    if (detail.startsWith(RUNNING_PREFIX) || !PERSIAN_RE.test(detail)) {
      return { kind: 'tools', label: s.tools }
    }

    // Persian detail — a human-readable note from the agent.
    const MAX = 80
    if (detail.length > MAX) {
      return { kind: 'note', label: `${detail.slice(0, MAX)}…`, fullLabel: detail }
    }
    return { kind: 'note', label: detail }
  }

  if (line.state === 'blocked') return { kind: 'blocked', label: s.blocked }
  // done and any other state fall through to 'done'
  return { kind: 'done', label: s.done }
}
