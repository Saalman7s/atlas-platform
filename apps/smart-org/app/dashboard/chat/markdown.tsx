'use client'

// Markdown renderer for assistant messages — powered by react-markdown
// (react-markdown + remark-gfm + remark-breaks, SMO-M30).
//
// Key decisions:
//  · remark-gfm: tables, task lists, strikethrough, autolinks, footnotes
//  · remark-breaks: single newline → <br> (Obsidian behavior)
//  · No rehype-raw: HTML in model output is escaped, not rendered
//  · Syntax highlighting: built-in lightweight tokenizer (zero extra deps);
//    rehype-highlight was not used because highlight.js is unavailable in
//    the local npm proxy — see card report for server install command
//  · Obsidian callouts: > [!NOTE], > [!WARNING], … via blockquote override
//  · Direction: every block gets dir computed by textDir() from text-dir.ts;
//    code is always ltr; each block computes its own direction independently
//
// External API (unchanged from hand-written parser):
//   export function Markdown({ text, className }: { text: string; className?: string })
//
// Also exports (kept for backward compat / markdown.check.ts):
//   splitTableCells, parseCellAlign, isTableSeparator, TableAlign

import { useState, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkBreaks from 'remark-breaks'
import { chatStrings } from './strings'
import { textDir } from './text-dir'

/* ───────────────────────────── direction helper ────────────────────────── */

/** Recursively extract plain text from a React node tree. */
function childText(node: ReactNode): string {
  if (typeof node === 'string') return node
  if (typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(childText).join('')
  if (node !== null && node !== undefined && typeof node === 'object' && 'props' in node) {
    return childText((node as React.ReactElement<{ children?: ReactNode }>).props.children)
  }
  return ''
}

/* ──────────────────────── built-in syntax tokenizer ────────────────────── */
// A lightweight regex tokenizer — no extra package needed.
// Handles: block comments, line comments, strings (triple and single/double/backtick),
// numbers, and keywords for JS/TS/Python/Rust/Go/bash.
// Good enough for LLM-generated code in the common languages.

type TokenKind = 'comment' | 'string' | 'keyword' | 'number' | 'plain'
interface SyntaxToken {
  kind: TokenKind
  text: string
}

const KEYWORD_RE =
  /^(?:abstract|as|async|await|break|case|catch|class|const|continue|debugger|declare|default|delete|do|else|enum|export|extends|finally|for|from|function|get|if|implements|import|in|instanceof|interface|let|module|namespace|new|null|of|override|package|private|protected|public|readonly|return|set|static|super|switch|this|throw|true|false|try|type|typeof|undefined|var|void|while|with|yield|def|del|elif|except|exec|global|lambda|nonlocal|pass|raise|and|or|not|is|None|True|False|fn|mut|use|impl|trait|struct|pub|mod|crate|self|Self)$/

// Order: block comment, line comment, triple-quoted string, single-line string, number, identifier
const TOKEN_RE =
  /(\/\*[\s\S]*?\*\/)|(\/\/[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?''')|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|([A-Za-z_$][A-Za-z0-9_$]*)/g

function tokenize(code: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = []
  let last = 0
  let m: RegExpExecArray | null
  TOKEN_RE.lastIndex = 0
  while ((m = TOKEN_RE.exec(code)) !== null) {
    if (m.index > last) tokens.push({ kind: 'plain', text: code.slice(last, m.index) })
    const [full, blockC, lineC, tripleStr, str, num, ident] = m as unknown as [
      string,
      string | undefined,
      string | undefined,
      string | undefined,
      string | undefined,
      string | undefined,
      string | undefined,
    ]
    if (blockC ?? lineC) tokens.push({ kind: 'comment', text: full })
    else if (tripleStr ?? str) tokens.push({ kind: 'string', text: full })
    else if (num) tokens.push({ kind: 'number', text: full })
    else if (ident && KEYWORD_RE.test(ident)) tokens.push({ kind: 'keyword', text: full })
    else tokens.push({ kind: 'plain', text: full })
    last = m.index + full.length
  }
  if (last < code.length) tokens.push({ kind: 'plain', text: code.slice(last) })
  return tokens
}

const TOKEN_CLASS: Record<TokenKind, string> = {
  comment: 'text-muted-foreground/70 italic',
  string: 'text-green-600 dark:text-green-400',
  keyword: 'text-blue-600 dark:text-blue-400 font-medium',
  number: 'text-amber-600 dark:text-amber-400',
  plain: '',
}

function HighlightedCode({ code }: { code: string }) {
  return (
    <>
      {tokenize(code).map((t, i) =>
        t.kind === 'plain' ? (
          t.text
        ) : (
          <span key={i} className={TOKEN_CLASS[t.kind]}>
            {t.text}
          </span>
        ),
      )}
    </>
  )
}

/* ───────────────────────────── inline code ─────────────────────────────── */

function InlineCode({ children }: { children: ReactNode }) {
  return (
    <code
      dir="ltr"
      className="mx-0.5 inline-block rounded bg-muted px-1.5 py-0.5 align-middle font-mono text-[0.8125rem] text-foreground"
    >
      {children}
    </code>
  )
}

/* ───────────────────────────── code block ───────────────────────────────── */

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
  const highlight = !!language && language !== 'text' && language !== 'plain'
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
        <code className="font-mono text-[0.8125rem] leading-6 text-foreground">
          {highlight ? <HighlightedCode code={code} /> : code}
        </code>
      </pre>
    </div>
  )
}

/* ─────────────────────────── Obsidian callouts ──────────────────────────── */
// Supported: > [!NOTE], [!TIP], [!IMPORTANT], [!WARNING], [!CAUTION],
//            [!INFO], [!QUESTION], [!DANGER], [!FAILURE], [!BUG], [!EXAMPLE]

const CALLOUT_RE =
  /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|INFO|QUESTION|DANGER|FAILURE|BUG|EXAMPLE)\]\s*(.*)/i

type CalloutType =
  | 'note'
  | 'tip'
  | 'important'
  | 'warning'
  | 'caution'
  | 'info'
  | 'question'
  | 'danger'
  | 'failure'
  | 'bug'
  | 'example'

const CALLOUT_STYLE: Record<CalloutType, string> = {
  note: 'border-blue-400/60 bg-blue-50/60 dark:bg-blue-950/30 dark:border-blue-500/40',
  info: 'border-blue-400/60 bg-blue-50/60 dark:bg-blue-950/30 dark:border-blue-500/40',
  tip: 'border-green-400/60 bg-green-50/60 dark:bg-green-950/30 dark:border-green-500/40',
  important: 'border-purple-400/60 bg-purple-50/60 dark:bg-purple-950/30 dark:border-purple-500/40',
  warning: 'border-amber-400/60 bg-amber-50/60 dark:bg-amber-950/30 dark:border-amber-500/40',
  caution: 'border-red-400/60 bg-red-50/60 dark:bg-red-950/30 dark:border-red-500/40',
  danger: 'border-red-400/60 bg-red-50/60 dark:bg-red-950/30 dark:border-red-500/40',
  failure: 'border-red-400/60 bg-red-50/60 dark:bg-red-950/30 dark:border-red-500/40',
  bug: 'border-red-400/60 bg-red-50/60 dark:bg-red-950/30 dark:border-red-500/40',
  question: 'border-teal-400/60 bg-teal-50/60 dark:bg-teal-950/30 dark:border-teal-500/40',
  example: 'border-zinc-400/60 bg-zinc-50/60 dark:bg-zinc-900/30 dark:border-zinc-600/40',
}

const CALLOUT_ICON: Record<CalloutType, string> = {
  note: 'ℹ',
  info: 'ℹ',
  tip: '💡',
  important: '❕',
  warning: '⚠',
  caution: '🚫',
  danger: '🚫',
  failure: '✗',
  bug: '🐛',
  question: '?',
  example: '→',
}

const CALLOUT_LABEL: Record<CalloutType, string> = {
  note: 'Note',
  info: 'Info',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
  danger: 'Danger',
  failure: 'Failure',
  bug: 'Bug',
  question: 'Question',
  example: 'Example',
}

/* ─────────────────────── react-markdown components ─────────────────────── */

const components: Components = {
  // ── paragraphs ─────────────────────────────────────────────────────────────
  p({ children }) {
    const dir = textDir(childText(children))
    return (
      <p dir={dir} className="my-1.5 leading-[1.6] [overflow-wrap:anywhere] first:mt-0 last:mb-0">
        {children}
      </p>
    )
  },

  // ── headings (shifted down by 2 levels to fit inside a chat bubble) ─────────
  h1({ children }) {
    const dir = textDir(childText(children))
    return (
      <h3 dir={dir} className="mb-1.5 mt-3 text-lg font-semibold first:mt-0">
        {children}
      </h3>
    )
  },
  h2({ children }) {
    const dir = textDir(childText(children))
    return (
      <h4 dir={dir} className="mb-1.5 mt-3 text-base font-semibold first:mt-0">
        {children}
      </h4>
    )
  },
  h3({ children }) {
    const dir = textDir(childText(children))
    return (
      <h5 dir={dir} className="mb-1 mt-2.5 text-sm font-semibold first:mt-0">
        {children}
      </h5>
    )
  },
  h4({ children }) {
    const dir = textDir(childText(children))
    return (
      <h5 dir={dir} className="mb-1 mt-2.5 text-sm font-semibold first:mt-0">
        {children}
      </h5>
    )
  },
  h5({ children }) {
    const dir = textDir(childText(children))
    return (
      <h6 dir={dir} className="mb-1 mt-2 text-sm font-medium first:mt-0">
        {children}
      </h6>
    )
  },
  h6({ children }) {
    const dir = textDir(childText(children))
    return (
      <h6 dir={dir} className="mb-1 mt-2 text-sm font-medium first:mt-0">
        {children}
      </h6>
    )
  },

  // ── lists (ul/ol handle nesting naturally; li handles direction + task lists)
  ul({ children, className }) {
    const isTask = typeof className === 'string' && className.includes('contains-task-list')
    return (
      <ul
        className={`my-2 space-y-0.5 ps-5 first:mt-0 last:mb-0 ${isTask ? '' : 'list-disc marker:text-muted-foreground'}`}
      >
        {children}
      </ul>
    )
  },
  ol({ children, start }) {
    return (
      <ol
        className="my-2 list-decimal space-y-0.5 ps-5 marker:text-muted-foreground first:mt-0 last:mb-0"
        start={start ?? undefined}
      >
        {children}
      </ol>
    )
  },
  li({ children, className }) {
    const isTask = typeof className === 'string' && className.includes('task-list-item')
    // For direction: use only the top-level text, not the recursive text of
    // nested lists (a nested list that changes language should not flip the
    // parent item direction).
    const ownText = Array.isArray(children)
      ? childText(
          (children as ReactNode[]).filter(
            (c) =>
              typeof c === 'string' ||
              (typeof c === 'object' &&
                c !== null &&
                'type' in c &&
                (c as React.ReactElement).type !== 'ul' &&
                (c as React.ReactElement).type !== 'ol'),
          ),
        )
      : childText(children)
    const dir = textDir(ownText)

    if (isTask) {
      return (
        <li dir={dir} className="list-none flex items-start gap-2 leading-[1.6] [overflow-wrap:anywhere]">
          {children}
        </li>
      )
    }
    return (
      <li dir={dir} className="leading-[1.6] [overflow-wrap:anywhere]">
        {children}
      </li>
    )
  },

  // ── task-list checkboxes (remark-gfm renders <input type=checkbox>) ─────────
  input({ type, checked }) {
    if (type === 'checkbox') {
      return (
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
              <path
                d="M1 4l3 3 5-6"
                stroke="currentColor"
                strokeWidth="1.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
      )
    }
    return <input type={type} />
  },

  // ── blockquote / Obsidian callout ───────────────────────────────────────────
  blockquote({ children }) {
    // Obsidian callout detection: check if the first line of the blockquote
    // starts with [!TYPE].  With remark-breaks, single-newline continuations
    // are <br> inside the same paragraph — childText extracts the full text.
    const full = childText(children)
    const firstLine = full.split('\n')[0] ?? ''
    const calloutMatch = CALLOUT_RE.exec(firstLine.trimStart())

    if (calloutMatch) {
      const type = calloutMatch[1].toLowerCase() as CalloutType
      const inlineTitle = calloutMatch[2].trim()
      const label = inlineTitle || (CALLOUT_LABEL[type] ?? type)
      // Body: everything after the first line (remark-breaks puts \n for <br>)
      const body = full.split('\n').slice(1).join('\n').trim()
      const style = CALLOUT_STYLE[type] ?? CALLOUT_STYLE.note
      const icon = CALLOUT_ICON[type] ?? 'ℹ'

      return (
        <div className={`my-2 rounded-md border border-s-4 px-3 py-2 ${style}`}>
          <div
            dir={textDir(label)}
            className="flex items-center gap-1.5 text-sm font-semibold"
          >
            <span aria-hidden="true">{icon}</span>
            <span>{label}</span>
          </div>
          {body && (
            <p dir={textDir(body)} className="mt-1 text-sm leading-[1.6]">
              {body}
            </p>
          )}
        </div>
      )
    }

    const dir = textDir(full)
    return (
      <blockquote
        dir={dir}
        className="my-2 border-s-2 border-border ps-3 leading-[1.6] text-muted-foreground"
      >
        {children}
      </blockquote>
    )
  },

  // ── horizontal rule ─────────────────────────────────────────────────────────
  hr() {
    return <hr className="my-3 border-border" />
  },

  // ── code blocks: `pre` wraps the whole block; `code` handles inline only ────
  pre({ children }) {
    // Children is the <code> element.  Extract language and plain text before
    // rendering the styled container.
    const child = (Array.isArray(children) ? children[0] : children) as
      | React.ReactElement<{ className?: string; children?: ReactNode }>
      | undefined
    const cls = child?.props?.className ?? ''
    const language = /language-(\w+)/.exec(cls)?.[1] ?? null
    const code = childText(child?.props?.children)
    return <CodeBlock language={language} code={code} />
  },
  code({ className, children }) {
    // No className → inline code.  With className → inside a <pre>; return
    // passthrough so the `pre` override can extract content.
    if (!className) {
      return <InlineCode>{children}</InlineCode>
    }
    return <code className={className}>{children}</code>
  },

  // ── table ───────────────────────────────────────────────────────────────────
  // Wrapper is overflow-x-auto so a wide table scrolls horizontally inside the
  // bubble without pushing the page layout.
  table({ children }) {
    return (
      <div className="my-2 max-w-full overflow-x-auto rounded-md border border-border">
        <table className="min-w-full border-collapse text-sm">{children}</table>
      </div>
    )
  },
  thead({ children }) {
    return <thead className="border-b border-border bg-muted/60">{children}</thead>
  },
  tr({ children }) {
    return (
      <tr className="border-b border-border last:border-0 odd:bg-transparent even:bg-muted/20 transition-colors hover:bg-muted/30">
        {children}
      </tr>
    )
  },
  th({ children, style }) {
    const dir = textDir(childText(children))
    return (
      <th dir={dir} style={style} className="min-w-[6rem] px-3 py-2 text-start font-medium text-foreground [overflow-wrap:anywhere]">
        {children}
      </th>
    )
  },
  td({ children, style }) {
    const dir = textDir(childText(children))
    return (
      <td dir={dir} style={style} className="min-w-[6rem] px-3 py-2 text-start text-foreground/90 [overflow-wrap:anywhere]">
        {children}
      </td>
    )
  },

  // ── inline ──────────────────────────────────────────────────────────────────
  a({ href, children }) {
    const safe = href && /^(https?:\/\/|mailto:)/i.test(href) ? href : undefined
    if (!safe) return <>{children}</>
    return (
      <a
        href={safe}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all text-primary underline underline-offset-2"
      >
        {children}
      </a>
    )
  },
  strong({ children }) {
    return <strong className="font-semibold">{children}</strong>
  },
  em({ children }) {
    return <em className="italic">{children}</em>
  },
  del({ children }) {
    return <del className="line-through opacity-70">{children}</del>
  },
}

/* ─────────────────────── backward-compat table utilities ───────────────── */
// Kept as exports: markdown.check.ts and any callers that import them.
// parseMarkdownBlocks is removed — react-markdown handles parsing internally.

/** Column alignment in a GFM table. `null` means default (direction-aware). */
export type TableAlign = 'left' | 'right' | 'center' | null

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

/* ──────────────────────────── main component ───────────────────────────── */

export function Markdown({ text, className }: { text: string; className?: string }) {
  return (
    <div className={['min-w-0 max-w-full', className].filter(Boolean).join(' ')}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  )
}
