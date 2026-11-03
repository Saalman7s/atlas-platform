import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * satori (the renderer behind `next/og`) silently drops the space between
 * certain Persian word pairs and glues them into one word — e.g.
 * `'همراه شما'` renders as «شماهمراه». `U+200F` (RLM) does not fix it;
 * `U+00A0` (NBSP) does. Every Persian string that goes into a satori tree
 * must be passed through `fa()` first.
 *
 * Measured in `docs/etebar/tasks/payment-receipt/PACK.md` § "Decision".
 */
export function fa(text: string): string {
  return text.replace(/ /g, ' ')
}

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const

/**
 * Converts Latin digits (`0-9`) to Persian digits (`۰-۹`) and `,` to the
 * Persian thousands separator `٬` (U+066C). Touches nothing else — a masked
 * card number from Zibal arrives in Latin digits and must stay readable as
 * such; the caller decides whether to convert it, not this function.
 */
export function faDigits(input: string | number): string {
  return String(input).replace(/[0-9,]/g, (ch) => (ch === ',' ? '٬' : PERSIAN_DIGITS[Number(ch)]))
}

/**
 * The shape `ImageResponse`'s `fonts` option expects
 * (`next/dist/compiled/@vercel/og`'s `SatoriOptions['fonts']` entry).
 * Re-declared here rather than imported so this package has no runtime
 * dependency on `next` — only a `peerDependency` for type users.
 */
export type SatoriFont = {
  name: string
  data: Buffer
  weight?: 400 | 700
  style: 'normal'
}

let cachedFonts: SatoriFont[] | null = null

/**
 * Reads `<publicDir>/fonts/vazirmatn/ttf/Vazirmatn-{Regular,Bold}.ttf` and
 * returns the `fonts` array `ImageResponse` expects. Buffers are cached in a
 * module-level variable — this runs on every receipt request.
 */
export async function loadVazirmatn(publicDir: string): Promise<SatoriFont[]> {
  if (cachedFonts) return cachedFonts

  const dir = join(publicDir, 'fonts', 'vazirmatn', 'ttf')
  const [regular, bold] = await Promise.all([
    readFile(join(dir, 'Vazirmatn-Regular.ttf')),
    readFile(join(dir, 'Vazirmatn-Bold.ttf')),
  ])

  cachedFonts = [
    { name: 'Vazirmatn', data: regular, weight: 400, style: 'normal' },
    { name: 'Vazirmatn', data: bold, weight: 700, style: 'normal' },
  ]
  return cachedFonts
}

/**
 * satori cannot fetch a relative `src` — every image in a receipt tree must
 * be inlined as a `data:` URI. Reads the file at `absPath` and returns it
 * base64-encoded.
 */
export async function dataUri(absPath: string, mime: string): Promise<string> {
  const buf = await readFile(absPath)
  return `data:${mime};base64,${buf.toString('base64')}`
}

/**
 * The shape satori accepts in place of a React element — satori does not
 * require React at runtime, it only walks `{ type, props }` nodes. This
 * package has no React dependency, so every element below is a plain object
 * literal, never JSX.
 */
export type SatoriNode = {
  type: string
  props: Record<string, unknown>
}

/** Net height (px) `perforation()` occupies in its flex parent — dashes + overlap gap, for
 *  callers that need to size a fixed-height canvas around it (see ETB-M11 receipt fix). */
export const PERFORATION_HEIGHT = 26

/**
 * The receipt's torn-paper edge, per PACK § "Receipt layout spec" item 5 — a dashed line
 * followed by a row of page-coloured "hole" circles that straddle the seam into whatever
 * comes next (the brand bar), via a negative `marginBottom` on the dot row. Needs to be
 * unmistakable at thumbnail size, not just technically present — undersized/pale dots on a
 * near-white page read as noise, not a tear (measured on the v1 render, ETB-M11 follow-up).
 */
export function perforation(pageColor: string, count = 20): SatoriNode {
  const dotSize = 26
  const dots: SatoriNode[] = Array.from({ length: count }, () => ({
    type: 'div',
    props: {
      style: { width: dotSize, height: dotSize, borderRadius: dotSize / 2, backgroundColor: pageColor, flexShrink: 0 },
    },
  }))
  const dashes: SatoriNode[] = Array.from({ length: 2 * count }, () => ({
    type: 'div',
    props: { style: { width: 10, height: 3, backgroundColor: pageColor, flexShrink: 0 } },
  }))

  return {
    type: 'div',
    props: {
      style: { display: 'flex', flexDirection: 'column', width: '100%' },
      children: [
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              flexDirection: 'row',
              justifyContent: 'space-between',
              width: '100%',
              paddingLeft: dotSize / 2,
              paddingRight: dotSize / 2,
              marginBottom: 10,
            },
            children: dashes,
          },
        },
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              flexDirection: 'row',
              justifyContent: 'space-between',
              width: '100%',
              marginBottom: -(dotSize / 2),
            },
            children: dots,
          },
        },
      ],
    },
  }
}

/**
 * The green brand bar at the bottom of the receipt, per PACK § "Receipt layout spec" item 6.
 * Content-agnostic on purpose: callers pass a `SatoriNode | SatoriNode[]` (typically a
 * cooperative-name + slogan column, already through `fa()`) rather than a single string, so
 * this primitive doesn't hard-code a one-line, one-size shape onto every future consumer.
 */
export function brandBar(children: SatoriNode | SatoriNode[], bg: string, radius: number, minHeight = 96): SatoriNode {
  return {
    type: 'div',
    props: {
      style: {
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        minHeight,
        backgroundColor: bg,
        borderBottomLeftRadius: radius,
        borderBottomRightRadius: radius,
        justifyContent: 'center',
        alignItems: 'center',
        padding: '14px 24px',
        color: '#ffffff',
      },
      children: Array.isArray(children) ? children : [children],
    },
  }
}
