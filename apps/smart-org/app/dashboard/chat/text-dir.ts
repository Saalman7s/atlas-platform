/**
 * Utilities for computing the CSS `dir` attribute from text content.
 *
 * Rule (SMO-M30): if a string contains at least one Arabic or Persian
 * character the direction is 'rtl'; otherwise 'ltr'.  The browser's
 * own `dir="auto"` rule is "first strong character wins", which makes
 * a Persian paragraph that starts with an English word or a path render
 * left-to-right.  `textDir` avoids that by scanning the whole string.
 *
 * Unicode ranges covered:
 *   U+0600–U+06FF  Arabic (includes all Persian letters)
 *   U+0750–U+077F  Arabic Supplement
 *   U+08A0–U+08FF  Arabic Extended-A / Extended-B
 *   U+FB50–U+FDFF  Arabic Presentation Forms-A
 *   U+FE70–U+FEFF  Arabic Presentation Forms-B
 */

const ARABIC_PERSIAN_RE = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/

/**
 * Returns `'rtl'` if `s` contains any Arabic or Persian character;
 * `'ltr'` otherwise.
 */
export function textDir(s: string): 'rtl' | 'ltr' {
  return ARABIC_PERSIAN_RE.test(s) ? 'rtl' : 'ltr'
}

/**
 * Split plain text into paragraphs at blank-line boundaries (one or more
 * consecutive blank lines collapse into one paragraph break).  Leading and
 * trailing whitespace on each paragraph is trimmed; empty-after-trim
 * paragraphs are dropped.
 *
 * Used when rendering user-typed messages paragraph-by-paragraph so that
 * each paragraph can receive its own `dir` attribute.
 */
export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
}
