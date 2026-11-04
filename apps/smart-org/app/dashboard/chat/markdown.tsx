'use client'

// A small Markdown renderer for assistant messages — deliberately NOT a new
// dependency (`package.json` is not this card's path, and SMO-M10 asked for
// it without one) and deliberately NOT `dangerouslySetInnerHTML`: the model's
// output is untrusted text, so it is parsed into React elements and React
// escapes it.
//
// Covered: paragraphs, ATX headings, ordered/unordered lists (with task-list
// checkboxes), GFM tables, blockquotes, thematic breaks, fenced code blocks,
// `inline code`, **bold**, *italic*, and [links](https://…) with an
// http/https/mailto allow-list.
// Not covered: nested lists (requires recursive parser — deferred SMO-M30).
//
// Direction rules (SMO-M10 → refined in SMO-M30):
//  · every block gets dir computed by textDir() — if the block contains any
//    Persian/Arabic character the direction is 'rtl', otherwise 'ltr'; this
//    fixes the common case of a Persian paragraph that starts with an English
//    word or a file path (dir="auto" would make the whole paragraph LTR);
//  · code, inline and fenced, is always dir="ltr" and monospace;
//  · a fenced block scrolls horizontally instead of widening the layout;
//  · a PARTIAL message mid-stream must render sanely: an unclosed fence is
//    rendered as a code block as it grows (so it never flickers into
//    garbage), and an unterminated `**`/`` ` `` is left as literal text.
import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { chatStrings } from './strings'
import { textDir } from './text-dir'

/* ──────────────────────────── inline ──────────────────────────── */

// One pass, longest-delimiter-first so `**bold**` wins over `*italic*`.
const INLINE_PATTERN =
  /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(__[^_\n]+__)|(\*[^*\n]+\*)|(_[^_\n]+_)|(\[[^\]\n]+\]\([^)\s]+\))/g

function safeHref(href: string): string | null {
  const trimmed = href.trim()
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) return trimmed
  return null // javascript:, data:, anything else → rendered as plain text
}

function InlineCode({ children }: { children: string }) {
  return (
    <code
      dir="ltr"
      className="mx-0.5 inline-block rounded bg-muted px-1.5 py-0.5 align-middle font-mono text-[0.8125rem] text-foreground"
    >
      {children}
    </code>
  )
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null
  INLINE_PATTERN.lastIndex = 0
  let i = 0
  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index))
    const token = match[0]
    const key = `${keyPrefix}-i${i++}`
    if (token.startsWith('`')) {
      nodes.push(<InlineCode key={key}>{token.slice(1, -1)}</InlineCode>)
    } else if (token.startsWith('**') || token.startsWith('__')) {
      nodes.push(
        <strong key={key} className="font-semibold">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('[')) {
      const splitAt = token.indexOf('](')
      const label = token.slice(1, splitAt)
      const href = safeHref(token.slice(splitAt + 2, -1))
      nodes.push(
        href ? (
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline underline-offset-2"
          >
            {label}
          </a>
        ) : (
          <Fragment key={key}>{token}</Fragment>
        ),
      )
    } else {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>,
      )
    }
    lastIndex = match.index + token.length
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex))
  return nodes
}

/* ──────────────────────────── blocks ──────────────────────────── */

/** Column alignment in a GFM table. `null` means default (direction-aware). */
type TableAlign = 'left' | 'right' | 'center' | null

type Block =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'list'; ordered: boolean; items: string[]; start?: number }
  | { kind: 'quote'; text: string }
  | { kind: 'rule' }
  | { kind: 'code'; language: string | null; code: string; closed: boolean }
  | { kind: 'table'; headers: string[]; aligns: TableAlign[]; rows: string[][] }

const HEADING = /^(#{1,6})\s+(.*)$/
const UNORDERED = /^\s{0,3}[-*+]\s+(.*)$/
const ORDERED = /^\s{0,3}([۰-۹٠-٩0-9]{1,9})[.)\-٫]\s+(.*)$/
const FENCE = /^\s{0,3}(?:```|~~~)\s*([\w+-]*)\s*$/
const QUOTE = /^\s{0,3}>\s?(.*)$/
const RULE = /^\s{0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/

// ── GFM table helpers ────────────────────────────────────────────────────────

/**
 * Split a GFM table row into cell strings.  Handles escaped pipes (`\|`)
 * inside cells and strips leading/trailing pipe characters from the row.
 */
export function splitTableCells(row: string): string[] {
  const inner = row.trim().replace(/^\||\|$/g, '')
  const cells: string[] = []
  let current = ''
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '\\' && inner[i + 1] === '|') {
      current += '|'
      i++
    } else if (inner[i] === '|') {
      cells.push(current.trim())
      current = ''
    } else {
      current += inner[i]
    }
  }
  cells.push(current.trim())
  return cells
}

/**
 * Parse a separator cell (e.g. `---`, `:---`, `---:`, `:---:`) into an
 * alignment value.  Returns `null` for default (direction-aware) alignment.
 */
export function parseCellAlign(cell: string): TableAlign {
  const c = cell.trim()
  if (/^:-+:$/.test(c)) return 'center'
  if (/^:-+$/.test(c)) return 'left'
  if (/^-+:$/.test(c)) return 'right'
  return null
}

/**
 * Returns true if `line` looks like a GFM table separator row
 * (every cell matches `/^\s*:?-+:?\s*$/`).
 */
export function isTableSeparator(line: string): boolean {
  const inner = line.trim().replace(/^\||\|$/g, '')
  if (!inner.trim()) return false
  return inner.split('|').every((c) => /^\s*:?-+:?\s*$/.test(c))
}

// Convert Persian (۰-۹) and Arabic-Indic (٠-٩) digits to ASCII (0-9)
function normalizeDigits(text: string): string {
  return text
    .replace(/[۰-۹]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x06f0 + 0x30))
    .replace(/[٠-٩]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x0660 + 0x30))
}

export function parseMarkdownBlocks(source: string): Block[] {
  const blocks: Block[] = []
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  let paragraph: string[] = []
  let quote: string[] = []
  let list: { ordered: boolean; items: string[]; start?: number } | null = null

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ kind: 'paragraph', text: paragraph.join('\n') })
      paragraph = []
    }
  }
  const flushQuote = () => {
    if (quote.length) {
      blocks.push({ kind: 'quote', text: quote.join('\n') })
      quote = []
    }
  }
  const flushList = () => {
    if (list) {
      blocks.push({ kind: 'list', ordered: list.ordered, items: list.items, start: list.start })
      list = null
    }
  }
  const flushAll = () => {
    flushParagraph()
    flushQuote()
    flushList()
  }

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    const fence = FENCE.exec(line)
    if (fence) {
      flushAll()
      const language = fence[1] || null
      const body: string[] = []
      let closed = false
      index++
      for (; index < lines.length; index++) {
        if (FENCE.test(lines[index])) {
          closed = true
          break
        }
        body.push(lines[index])
      }
      // An unclosed fence (the normal mid-stream case) still renders as a
      // code block, so the shape on screen does not change when the closing
      // fence finally arrives.
      blocks.push({ kind: 'code', language, code: body.join('\n'), closed })
      continue
    }

    if (!line.trim()) {
      flushAll()
      continue
    }

    const heading = HEADING.exec(line)
    if (heading) {
      flushAll()
      blocks.push({ kind: 'heading', level: heading[1].length, text: heading[2] })
      continue
    }

    if (RULE.test(line)) {
      flushAll()
      blocks.push({ kind: 'rule' })
      continue
    }

    const quoted = QUOTE.exec(line)
    if (quoted) {
      flushParagraph()
      flushList()
      quote.push(quoted[1])
      continue
    }

    const ordered = ORDERED.exec(line)
    if (ordered) {
      flushParagraph()
      flushQuote()
      if (!list || !list.ordered) {
        flushList()
        const normalizedStart = normalizeDigits(ordered[1])
        const start = parseInt(normalizedStart, 10)
        list = { ordered: true, items: [], start: isNaN(start) ? undefined : start }
      }
      list.items.push(ordered[2])
      continue
    }

    const unordered = UNORDERED.exec(line)
    if (unordered) {
      flushParagraph()
      flushQuote()
      if (!list || list.ordered) {
        flushList()
        list = { ordered: false, items: [] }
      }
      list.items.push(unordered[1])
      continue
    }

    // GFM table: current line has a pipe AND next line is a separator row.
    // The separator row is consumed here; data rows are collected below.
    if (line.includes('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1]!)) {
      flushAll()
      const headers = splitTableCells(line)
      const aligns = splitTableCells(lines[index + 1]!).map(parseCellAlign)
      index += 2 // skip header + separator; index now on first data row
      const rows: string[][] = []
      for (; index < lines.length; index++) {
        const rowLine = lines[index]!
        if (!rowLine.trim() || !rowLine.includes('|')) {
          // Past the table — step back so the outer for loop lands here.
          index--
          break
        }
        rows.push(splitTableCells(rowLine))
      }
      blocks.push({ kind: 'table', headers, aligns, rows })
      continue
    }

    // A plain line that continues the current list item (lazy continuation)
    // reads better appended to it than as a new paragraph.
    if (list && list.items.length) {
      list.items[list.items.length - 1] += `\n${line.trim()}`
      continue
    }
    if (quote.length) {
      quote[quote.length - 1] += `\n${line.trim()}`
      continue
    }
    paragraph.push(line)
  }

  flushAll()
  return blocks
}

/** CSS text-alignment class for each explicit GFM column alignment. */
const TABLE_ALIGN_CLASS: Record<NonNullable<TableAlign>, string> = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
}

/** Matches a task-list checkbox at the start of an unordered list item. */
const TASK_ITEM_RE = /^\[([ xX])\]\s+([\s\S]*)$/

const HEADING_CLASS: Record<number, string> = {
  1: 'text-lg font-semibold',
  2: 'text-base font-semibold',
  3: 'text-sm font-semibold',
  4: 'text-sm font-semibold',
  5: 'text-sm font-medium',
  6: 'text-sm font-medium',
}

function CodeBlock({ language, code }: { language: string | null; code: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // clipboard denied (insecure origin, permission) — nothing to report
    }
  }
  return (
    <div className="group relative my-2 rounded-md border border-border bg-muted/60">
      <div className="flex items-center justify-between gap-2 border-b border-border px-2.5 py-1">
        <span dir="ltr" className="font-mono text-[0.6875rem] text-muted-foreground">
          {language ?? ''}
        </span>
        <button
          type="button"
          onClick={copy}
          className="rounded px-1.5 py-0.5 text-[0.6875rem] text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
        >
          {copied ? chatStrings.copied : chatStrings.copyCode}
        </button>
      </div>
      {/* overflow-x-auto, not wrap: a long line scrolls instead of widening the bubble */}
      <pre dir="ltr" className="overflow-x-auto px-3 py-2 text-start">
        <code className="font-mono text-[0.8125rem] leading-6 text-foreground">{code}</code>
      </pre>
    </div>
  )
}

export function Markdown({ text, className }: { text: string; className?: string }) {
  const blocks = useMemo(() => parseMarkdownBlocks(text), [text])
  return (
    <div className={className}>
      {blocks.map((block, index) => {
        const key = `b${index}`
        switch (block.kind) {
          case 'heading': {
            const Tag = `h${Math.min(block.level + 2, 6)}` as 'h3'
            return (
              <Tag key={key} dir={textDir(block.text)} className={`mt-3 mb-1.5 first:mt-0 ${HEADING_CLASS[block.level]}`}>
                {renderInline(block.text, key)}
              </Tag>
            )
          }
          case 'list': {
            // Direction per list item so a mixed-language list renders each
            // item in its natural direction.
            // Task-list detection: an unordered item whose text starts with
            // `[ ]` or `[x]` / `[X]` renders a checkbox instead of a bullet.
            const renderLi = (item: string, itemKey: string) => {
              const task = !block.ordered ? TASK_ITEM_RE.exec(item) : null
              if (task) {
                const checked = task[1] !== ' '
                const text = task[2]!
                return (
                  <li key={itemKey} dir={textDir(text)} className="list-none flex items-start gap-2 leading-7">
                    <span
                      aria-hidden="true"
                      className={`mt-[0.2rem] inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                        checked
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-muted-foreground/40'
                      }`}
                    >
                      {checked && (
                        <svg viewBox="0 0 10 8" className="h-2.5 w-2.5" aria-hidden="true">
                          <path d="M1 4l3 3 5-6" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </span>
                    <span className="whitespace-pre-wrap">{renderInline(text, itemKey)}</span>
                  </li>
                )
              }
              return (
                <li key={itemKey} dir={textDir(item)} className="whitespace-pre-wrap leading-7">
                  {renderInline(item, itemKey)}
                </li>
              )
            }
            return block.ordered ? (
              <ol key={key} className="my-2 list-decimal space-y-1 ps-5 marker:text-muted-foreground" start={block.start}>
                {block.items.map((item, itemIndex) => renderLi(item, `${key}-${itemIndex}`))}
              </ol>
            ) : (
              <ul key={key} className="my-2 list-disc space-y-1 ps-5 marker:text-muted-foreground">
                {block.items.map((item, itemIndex) => renderLi(item, `${key}-${itemIndex}`))}
              </ul>
            )
          }
          case 'quote':
            return (
              <blockquote
                key={key}
                dir={textDir(block.text)}
                className="my-2 whitespace-pre-wrap border-s-2 border-border ps-3 leading-7 text-muted-foreground"
              >
                {renderInline(block.text, key)}
              </blockquote>
            )
          case 'rule':
            return <hr key={key} className="my-3 border-border" />
          case 'code':
            return <CodeBlock key={key} language={block.language} code={block.code} />
          case 'table': {
            // The wrapper is `overflow-x-auto` so a wide table scrolls
            // horizontally inside the bubble without pushing the page layout.
            return (
              <div key={key} className="my-2 overflow-x-auto rounded-md border border-border">
                <table className="w-max min-w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/60">
                      {block.headers.map((h, ci) => (
                        <th
                          key={ci}
                          dir={textDir(h)}
                          className={`px-3 py-2 font-medium text-foreground ${
                            block.aligns[ci] ? TABLE_ALIGN_CLASS[block.aligns[ci]!] : 'text-start'
                          }`}
                        >
                          {renderInline(h, `${key}-th${ci}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, ri) => (
                      <tr
                        key={ri}
                        className="border-b border-border last:border-0 odd:bg-transparent even:bg-muted/20 hover:bg-muted/30 transition-colors"
                      >
                        {row.map((cell, ci) => (
                          <td
                            key={ci}
                            dir={textDir(cell)}
                            className={`px-3 py-2 text-foreground/90 ${
                              block.aligns[ci] ? TABLE_ALIGN_CLASS[block.aligns[ci]!] : 'text-start'
                            }`}
                          >
                            {renderInline(cell, `${key}-td${ri}-${ci}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
          case 'paragraph':
          default:
            return (
              <p key={key} dir={textDir(block.text)} className="my-1.5 whitespace-pre-wrap leading-7 first:mt-0 last:mb-0">
                {renderInline(block.text, key)}
              </p>
            )
        }
      })}
    </div>
  )
}
