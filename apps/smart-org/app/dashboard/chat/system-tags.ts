/**
 * system-tags.ts — pure (no React) parser for Claude system-XML tags that
 * appear verbatim inside session transcript messages.
 *
 * parseSystemTags(text) splits the input into a list of Segments:
 *   - 'text'               — plain prose, passed through unchanged
 *   - 'task-notification'  — a finished/stopped/failed background agent
 *   - 'cross-session-message' — a message forwarded from another session
 *   - 'system-reminder'    — an injected system-reminder block
 *   - 'command'            — a slash command invocation (command-name +
 *                            optional command-message/command-args/stdout)
 *
 * Unknown or structurally broken tags are left as plain text so nothing
 * is ever silently dropped.
 */

// ── types ─────────────────────────────────────────────────────────────────────

export interface TaskNotificationUsage {
  subagentTokens: number | null
  toolUses: number | null
  durationMs: number | null
}

export type TaskNotificationStatus = 'completed' | 'failed' | 'stopped' | string

export interface TaskNotificationFields {
  taskId: string
  toolUseId: string
  outputFile: string
  status: TaskNotificationStatus
  /** Full summary string, e.g. `Agent "Name" finished` */
  summary: string
  note: string
  result: string
  usage: TaskNotificationUsage
  worktree: string
}

export interface CrossSessionMessageFields {
  from: string
  fromName: string
  fromMode: string
  body: string
}

export type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'task-notification'; raw: string; fields: TaskNotificationFields }
  | { kind: 'cross-session-message'; raw: string; fields: CrossSessionMessageFields }
  | { kind: 'system-reminder'; raw: string; content: string }
  | { kind: 'command'; raw: string; name: string; message: string; args: string; stdout: string }

// ── low-level XML helpers ─────────────────────────────────────────────────────

/**
 * Extract the text content of the FIRST occurrence of `<tag>…</tag>` inside
 * `source`.  Returns '' when the element is absent.  Does not handle nested
 * elements of the same tag name, which never occurs in Claude's tags.
 */
function child(source: string, tag: string): string {
  const open = `<${tag}>`
  const close = `</${tag}>`
  const start = source.indexOf(open)
  if (start === -1) return ''
  const contentStart = start + open.length
  const end = source.indexOf(close, contentStart)
  if (end === -1) return source.slice(contentStart).trim()
  return source.slice(contentStart, end).trim()
}

/**
 * Parse attributes from an opening tag string such as
 *   `<cross-session-message from="…" from-name="…" from-mode="…">`
 * Returns a plain object whose keys are the attribute names.
 * Both single-quoted and double-quoted values are handled.
 */
function parseAttrs(openTag: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  // Match: key="value" or key='value'
  const re = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g
  let m: RegExpExecArray | null
  while ((m = re.exec(openTag)) !== null) {
    attrs[m[1]!] = (m[2] ?? m[3] ?? '').trim()
  }
  return attrs
}

// ── per-tag parsers ───────────────────────────────────────────────────────────

function parseTaskNotification(raw: string): TaskNotificationFields {
  const usageRaw = child(raw, 'usage')
  return {
    taskId: child(raw, 'task-id'),
    toolUseId: child(raw, 'tool-use-id'),
    outputFile: child(raw, 'output-file'),
    status: child(raw, 'status') || 'completed',
    summary: child(raw, 'summary'),
    note: child(raw, 'note'),
    result: child(raw, 'result'),
    usage: {
      subagentTokens: parseIntOrNull(child(usageRaw, 'subagent_tokens')),
      toolUses: parseIntOrNull(child(usageRaw, 'tool_uses')),
      durationMs: parseIntOrNull(child(usageRaw, 'duration_ms')),
    },
    worktree: child(raw, 'worktree'),
  }
}

function parseCrossSessionMessage(
  raw: string,
  openTag: string,
): CrossSessionMessageFields {
  const attrs = parseAttrs(openTag)
  // body is everything between the first `>` and the closing tag
  const bodyStart = raw.indexOf('>') + 1
  const bodyEnd = raw.lastIndexOf('</cross-session-message>')
  const body = bodyEnd > bodyStart
    ? raw.slice(bodyStart, bodyEnd).trim()
    : raw.slice(bodyStart).trim()
  return {
    from: attrs['from'] ?? '',
    fromName: attrs['from-name'] ?? '',
    fromMode: attrs['from-mode'] ?? '',
    body,
  }
}

function parseIntOrNull(s: string): number | null {
  if (!s) return null
  const n = parseInt(s, 10)
  return isNaN(n) ? null : n
}

// ── top-level scanner ─────────────────────────────────────────────────────────

/**
 * Names of the top-level tags we recognise.  Order matters: longer names
 * before their prefixes (e.g. `local-command-stdout` before hypothetical
 * `local-command`).
 */
const TOP_TAGS = [
  'task-notification',
  'cross-session-message',
  'system-reminder',
  'command-name',
  'command-message',
  'command-args',
  'local-command-stdout',
] as const

type TopTag = (typeof TOP_TAGS)[number]

/** Command-related tag names, used for grouping. */
const COMMAND_TAGS = new Set<string>([
  'command-name',
  'command-message',
  'command-args',
  'local-command-stdout',
])

interface RawTag {
  start: number
  end: number    // exclusive — index after `>`
  tag: TopTag
  raw: string    // the full matched string including delimiters
  openTag: string // just the opening tag `<tag …>`
}

/**
 * Scan `text` from `fromIndex` and find the next occurrence of any top-level
 * recognised tag.  Returns `null` when no more tags exist.
 */
function findNextTag(text: string, fromIndex: number): RawTag | null {
  let best: RawTag | null = null

  for (const tag of TOP_TAGS) {
    const openPat = `<${tag}`
    let searchFrom = fromIndex
    while (true) {
      const openStart = text.indexOf(openPat, searchFrom)
      if (openStart === -1) break

      // The character after `<tag` must be `>` or ` ` (attr) or `/`.
      const after = text[openStart + openPat.length]
      if (after !== '>' && after !== ' ' && after !== '\t' && after !== '\n' && after !== '/') {
        // Not a real tag — skip past this position.
        searchFrom = openStart + 1
        continue
      }

      // Find the end of the opening tag.
      const openTagEnd = text.indexOf('>', openStart)
      if (openTagEnd === -1) break  // malformed; treat as not found

      const openTag = text.slice(openStart, openTagEnd + 1)

      // Self-closing?
      if (openTag.endsWith('/>')) {
        const rawTag: RawTag = {
          start: openStart,
          end: openTagEnd + 1,
          tag,
          raw: openTag,
          openTag,
        }
        if (!best || rawTag.start < best.start) best = rawTag
        break
      }

      // Find the matching closing tag.
      const closeTag = `</${tag}>`
      const closeStart = text.indexOf(closeTag, openTagEnd + 1)
      if (closeStart === -1) {
        // No closing tag — treat as plain text, skip.
        searchFrom = openStart + 1
        continue
      }

      const rawTag: RawTag = {
        start: openStart,
        end: closeStart + closeTag.length,
        tag,
        raw: text.slice(openStart, closeStart + closeTag.length),
        openTag,
      }
      if (!best || rawTag.start < best.start) best = rawTag
      break
    }
  }

  return best
}

/**
 * Split `text` into segments, recognising the top-level Claude system tags.
 * Unknown/broken tags are left as plain text so nothing is silently lost.
 */
export function parseSystemTags(text: string): Segment[] {
  const segments: Segment[] = []
  let pos = 0

  // Collect all raw tags sorted by position, then post-process to group
  // consecutive command-* tags.
  const rawTags: RawTag[] = []
  let searchFrom = 0
  while (true) {
    const found = findNextTag(text, searchFrom)
    if (!found) break
    rawTags.push(found)
    searchFrom = found.end
  }

  // Build segments: text gaps + typed tag segments.
  // We walk rawTags and group consecutive command-* entries.
  let tagIndex = 0
  while (tagIndex <= rawTags.length) {
    const rt = rawTags[tagIndex]

    // Flush text between pos and the next tag (or end of string).
    const tagStart = rt ? rt.start : text.length
    if (tagStart > pos) {
      const gap = text.slice(pos, tagStart)
      if (gap.trim()) {
        segments.push({ kind: 'text', text: gap })
      } else if (gap && segments.length > 0) {
        // Whitespace-only gap: attach to previous text if any, otherwise drop.
        const last = segments[segments.length - 1]
        if (last && last.kind === 'text') {
          segments[segments.length - 1] = { kind: 'text', text: last.text + gap }
        }
      }
    }

    if (!rt) break

    if (COMMAND_TAGS.has(rt.tag)) {
      // Collect this and any immediately-following command-* tags into one
      // command segment.  "Immediately following" means only whitespace
      // between them.
      let name = ''
      let message = ''
      let args = ''
      let stdout = ''
      let groupEnd = rt.start
      let groupRaw = ''

      let j = tagIndex
      while (j < rawTags.length) {
        const cr = rawTags[j]!
        if (!COMMAND_TAGS.has(cr.tag)) break
        // Check that only whitespace sits between the previous group end and
        // this tag's start (allowing them to be non-adjacent if separated by
        // pure whitespace, which the transcript normalisation sometimes adds).
        if (j > tagIndex && !text.slice(groupEnd, cr.start).trim() === false) {
          // There is non-whitespace content between tags — stop the group.
          if (text.slice(groupEnd, cr.start).trim()) break
        }
        groupRaw += (j > tagIndex ? text.slice(groupEnd, cr.start) : '') + cr.raw
        groupEnd = cr.end
        const tagContent = child(cr.raw, cr.tag)
        if (cr.tag === 'command-name') name = tagContent
        else if (cr.tag === 'command-message') message = tagContent
        else if (cr.tag === 'command-args') args = tagContent
        else if (cr.tag === 'local-command-stdout') stdout = tagContent
        j++
      }

      segments.push({
        kind: 'command',
        raw: groupRaw,
        name,
        message,
        args,
        stdout,
      })
      pos = groupEnd
      tagIndex = j
      continue
    }

    // Non-command tags.
    switch (rt.tag) {
      case 'task-notification':
        segments.push({
          kind: 'task-notification',
          raw: rt.raw,
          fields: parseTaskNotification(rt.raw),
        })
        break

      case 'cross-session-message':
        segments.push({
          kind: 'cross-session-message',
          raw: rt.raw,
          fields: parseCrossSessionMessage(rt.raw, rt.openTag),
        })
        break

      case 'system-reminder':
        segments.push({
          kind: 'system-reminder',
          raw: rt.raw,
          content: child(rt.raw, 'system-reminder'),
        })
        break

      default:
        // Unknown tag — emit as text.
        segments.push({ kind: 'text', text: rt.raw })
        break
    }

    pos = rt.end
    tagIndex++
  }

  return segments
}

// ── human-readable Persian summaries (used by the display component) ──────────

/** Extract the agent name from a summary string like `Agent "Name" finished`. */
export function agentNameFromSummary(summary: string): string {
  const m = /Agent\s+"([^"]+)"/.exec(summary) ?? /Agent\s+"([^"]+)"/.exec(summary)
  return m ? m[1]! : summary
}

/**
 * Returns a short Persian label for a task-notification.
 * Examples:
 *   completed → «دستیار «Foo» تمام شد»
 *   stopped   → «دستیار «Foo» متوقف شد (حد نوبت)»
 *   failed    → «دستیار «Foo» شکست خورد»
 */
export function taskNotificationLabel(fields: TaskNotificationFields): string {
  const name = agentNameFromSummary(fields.summary)
  const isStopLimit =
    fields.status === 'stopped' ||
    fields.summary.includes('turn limit') ||
    fields.summary.includes('stopped at its')
  if (isStopLimit) return `دستیار «${name}» متوقف شد (حد نوبت)`
  if (fields.status === 'failed' || fields.summary.includes('failed')) {
    return `دستیار «${name}» شکست خورد`
  }
  return `دستیار «${name}» تمام شد`
}

/**
 * Returns true when `text` contains at least one recognised system tag
 * (task-notification, cross-session-message, system-reminder, or any
 * command-* tag) that lies **outside** any `<pasted_content>` block.
 *
 * Content inside `<pasted_content …>…</pasted_content>` is verbatim user
 * text — system-like tags inside it are intentionally ignored.  This is the
 * guard for the transcript bubble routing in session-chat.tsx: a user turn
 * whose only apparent system tags are inside a paste stays in the user (blue)
 * bubble; a turn with real system tags outside the paste routes to
 * SystemTagsView.
 */
export function containsSystemTags(text: string): boolean {
  // Strip every <pasted_content …>…</pasted_content …> region so their inner
  // content is invisible to the tag scan that follows.
  // The CLI's bracketed-paste mode emits `</pasted_content id="…">` (with an
  // id attribute on the closing tag), so the closing pattern is `[^>]*>` rather
  // than a bare `>`.
  const stripped = text.replace(/<pasted_content[^>]*>[\s\S]*?<\/pasted_content[^>]*>/g, '')
  return TOP_TAGS.some(tag => {
    const pat = `<${tag}`
    const idx = stripped.indexOf(pat)
    if (idx === -1) return false
    // Confirm the character after the tag name is `>`, ` `, tab, newline or
    // `/` — the same guard used in findNextTag — so partial prefix matches
    // (e.g. `<task-notification-extra`) are not counted.
    const ch = stripped[idx + pat.length]
    return ch === '>' || ch === ' ' || ch === '\t' || ch === '\n' || ch === '/'
  })
}

/**
 * Format a duration given in milliseconds as a Persian-friendly string:
 * under 1 s → ms, under 60 s → seconds, otherwise minutes.
 */
export function formatDurationFa(ms: number): string {
  if (ms < 1000) return `${ms} ms`
  if (ms < 60_000) return `${Math.round(ms / 1000)} ثانیه`
  return `${Math.round(ms / 60_000)} دقیقه`
}
