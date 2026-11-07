/**
 * Template version — bump this string whenever the receipt layout changes.
 * Receipt-cache keys include this value, so old cached PNGs are automatically
 * bypassed (they become orphan objects in MinIO and can be pruned with a
 * lifecycle rule). ETB-M15-02.
 */
export const RECEIPT_TEMPLATE_VERSION = 'v1'

/**
 * Builds the «فیش پرداختی» receipt PNG for a Zibal share purchase (PACK.md §"Receipt
 * layout spec", §"Decision", card 4). Pure rendering module — no `db`, no auth, no
 * `next/server`. Takes a `ReceiptData` (see `./receipt.ts`) and produces pixels.
 *
 * Split in two per the card: `buildReceiptElement` builds the satori element tree (used
 * by both the route and `scripts/receipt-preview.ts`, which has no server to hit) — async,
 * since it renders small measurement probes to correct Persian text positioning (see
 * `measureRightGap`) — and `renderReceiptPng` wraps it with `ImageResponse` and returns a
 * `Buffer`.
 *
 * `next/og` has no documented `pixelRatio` option in the installed Next (16.2.10) — only
 * `width`/`height`/`fonts`/`emoji`/`debug` — so every dimension below is hand-doubled
 * (card 4 §must: "do not ship a 1× image"). Treat every px value here as already 2×;
 * there is no separate 1× design.
 */
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { fa, faDigits, loadVazirmatn, dataUri, perforation, brandBar, type SatoriNode, type SatoriFont } from '@atlas/og'
import { toJalaliDateTime } from '@atlas/persian-date'
import { formatRial } from '@/lib/utils/format'
import type { ReceiptData } from './receipt'

const PAGE_BG = '#f1f5f9'
const CARD_BG = '#ffffff'
const GREEN = '#16a34a'
const LABEL_COLOR = '#64748b'
const VALUE_COLOR = '#0f172a'
const GREY_SUBLINE = '#94a3b8'

const CARD_RADIUS = 28 // 14 × 2
const CARD_WIDTH = 760 // card width inside the 880-wide page
const PAGE_WIDTH = 880
// PAGE_HEIGHT was a fixed 1520 — card 4c item E makes it content-dependent, computed in
// `buildReceiptElement` from the actual row count and sub-line presence.

/** Any already-Persian-digit label/value string, still passed through `fa()`. */
function p(text: string): string {
  return fa(text)
}

/**
 * Number + unit as two flex children, never one mixed string: satori lays a mixed
 * Persian/digit string out so the unit lands on the right («ریال ۲۰…», read first in RTL).
 * Satori's flex `row` is always left-to-right, so [unit, number] puts the number on the
 * right where an RTL reader starts — «۲۰٬۵۰۰٬۰۰۰ ریال».
 */
function numberWithUnit(num: string, unit: string, gap = 10): SatoriNode {
  return {
    type: 'div',
    props: {
      style: { display: 'flex', flexDirection: 'row', alignItems: 'baseline' },
      children: [
        { type: 'div', props: { style: { display: 'flex', marginRight: gap }, children: p(unit) } },
        { type: 'div', props: { style: { display: 'flex' }, children: num } },
      ],
    },
  }
}

/** ریال amount, Persian digits with «٬» separators. */
function rialAmount(value: number): SatoriNode {
  const num = formatRial(value).replace(/\s*ریال\s*$/, '')
  return numberWithUnit(faDigits(num), 'ریال')
}

/**
 * satori (the renderer behind `next/og`, bundled inside Next — not a direct dependency,
 * so its text-measurement pass cannot be patched) over-estimates the layout width of
 * Persian/Arabic strings versus what it actually paints: it measures each character at
 * its **isolated-form** advance but paints the **shaped** (joined) glyphs, which are
 * narrower. Confirmed by rendering text right-flush (`justifyContent: 'flex-end'`) in a
 * box of known width and comparing the box's right edge (always correctly placed — flex
 * positions the *box* correctly) to the right-most painted pixel (always short of that
 * edge, by an amount that does not correlate with character count and does depend on the
 * box's own width — a narrower box than the text's natural width changes satori's
 * internal layout, so the gap is NOT just a function of the string).
 *
 * No font-shaping library (`opentype.js`/`fontkit`) is resolvable in this workspace, and
 * the bundled satori (`next/dist/compiled/@vercel/og`, minified) exports only
 * `ImageResponse` — no text-measurement API. So this measures the gap the only way
 * available at runtime: render the string once into a tiny throwaway canvas **at the same
 * container width it will actually be laid out in**, right-flush, decode the PNG with
 * `sharp` (already a real workspace dependency — `~0.34.5` in the repo root
 * `package.json`, used by Next's own image optimizer, not a new one added for this), and
 * find the right-most painted pixel. This replaces the old `LABEL_RIGHT_CORRECTION_PX`
 * hand-measured table and every hard-coded `marginLeft`/`marginRight` in this file — it
 * works for *any* string, including per-tenant data satori has never seen before
 * (`data.tenantName`), not just the 10 literal labels a table could enumerate.
 *
 * Costs one extra tiny `ImageResponse` render per distinct (text, fontSize, weight,
 * containerWidth) tuple — negligible next to the main 880×1520 render. Memoised in
 * `measureRightGapCache` (card 4e item 2) since `centredText`'s callers (title, subline,
 * slogan) pass fixed strings, and `tenantName` repeats per org — only ever cold on the
 * very first receipt for a given string.
 */
const measureRightGapCache = new Map<string, number>()

async function measureRightGap(text: string, fontSize: number, weight: 400 | 700, containerWidth: number, fonts: SatoriFont[]): Promise<number> {
  const cacheKey = `${text}\u0000${fontSize}\u0000${weight}\u0000${containerWidth}`
  const cached = measureRightGapCache.get(cacheKey)
  if (cached !== undefined) return cached

  const probeHeight = Math.ceil(fontSize * 1.6)
  const tree: SatoriNode = {
    type: 'div',
    props: {
      style: { display: 'flex', width: containerWidth, height: probeHeight, backgroundColor: '#000000', justifyContent: 'flex-end', alignItems: 'center', fontFamily: 'Vazirmatn' },
      children: { type: 'div', props: { style: { display: 'flex', fontSize, fontWeight: weight, color: '#ffffff' }, children: p(text) } },
    },
  }
  const image = new ImageResponse(tree as unknown as ConstructorParameters<typeof ImageResponse>[0], { width: containerWidth, height: probeHeight, fonts })
  const buf = Buffer.from(await image.arrayBuffer())
  const { data, info } = await sharp(buf).raw().ensureAlpha().toBuffer({ resolveWithObject: true })
  const { width, height, channels } = info
  let gap = 0 // blank/whitespace text — nothing to correct
  outer: for (let x = width - 1; x >= 0; x--) {
    for (let y = 0; y < height; y++) {
      if (data[(y * width + x) * channels] > 20) {
        gap = width - 1 - x
        break outer
      }
    }
  }
  measureRightGapCache.set(cacheKey, gap)
  return gap
}

/** Fixed width of the label column in `row()` — any probe for it must use the same width,
 *  since a box narrower than the text's natural width changes satori's layout. */
const LABEL_COLUMN_WIDTH = 200
const LABEL_FONT_SIZE = 28

/**
 * Row-label right-edge correction (card 4e item 1 — regression on the two longest labels).
 *
 * `measureRightGap`'s isolated black-box probe (a bare div in a throwaway canvas) gave the
 * wrong answer for exactly «شماره پیگیری» and «شناسه تراکنش»: it measured a smaller gap than
 * the real row needs, so after `row()` applied it those two labels landed 8-16px short of
 * every other label's right edge. Confirmed by direct comparison (card 4e report): rendering
 * the *same* label inside the real `row()`/column/card/page nesting (correction forced to 0,
 * then reading back where the ink actually lands) gives a different, larger gap than the
 * isolated probe for these two strings — satori's layout for a label box does not reliably
 * match between a tiny standalone probe and the same box embedded in the real flex tree, and
 * only a few of the ten labels are wide enough to expose the difference.
 *
 * Fix: measure inside a minimal copy of the real structure (page → card → padding box → rows
 * column → one zero-correction row) instead of a bare box, then read back the shortfall from
 * the card's known inner-right-edge x (`ROW_LABEL_TARGET_X`) directly — no isolated probe, no
 * per-string override. Confirmed value-independent (same result for four different `value`
 * strings including empty — `row()`'s `flexGrow: 1` value column absorbs all of it), so the
 * probe always uses an empty value and the result is cacheable by label text alone. Labels are
 * a fixed ~10-string set, so after the first receipt this is a cache hit for every one of them.
 */
const labelCorrectionCache = new Map<string, number>()

/** Absolute x of the card's inner-right content edge in the final PAGE_WIDTH×* render — card
 *  left edge (page centers the card) + card padding + row width. Row labels must land here. */
const ROW_LABEL_TARGET_X = (PAGE_WIDTH - CARD_WIDTH) / 2 + 48 + (CARD_WIDTH - 48 * 2)

async function measureLabelCorrection(label: string, fonts: SatoriFont[]): Promise<number> {
  const cached = labelCorrectionCache.get(label)
  if (cached !== undefined) return cached

  const probeRow = row(label, '', 0)
  const skeleton: SatoriNode = {
    type: 'div',
    props: {
      style: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: PAGE_WIDTH, backgroundColor: PAGE_BG, paddingTop: 60, fontFamily: 'Vazirmatn' },
      children: {
        type: 'div',
        props: {
          style: { display: 'flex', flexDirection: 'column', width: CARD_WIDTH, backgroundColor: CARD_BG },
          children: {
            type: 'div',
            props: {
              style: { display: 'flex', flexDirection: 'column', width: '100%', padding: 48 },
              children: { type: 'div', props: { style: { display: 'flex', flexDirection: 'column', width: '100%', marginTop: 32 }, children: probeRow } },
            },
          },
        },
      },
    },
  }
  const probeCanvasHeight = 400
  const image = new ImageResponse(skeleton as unknown as ConstructorParameters<typeof ImageResponse>[0], { width: PAGE_WIDTH, height: probeCanvasHeight, fonts })
  const buf = Buffer.from(await image.arrayBuffer())
  const { data, info } = await sharp(buf).raw().ensureAlpha().toBuffer({ resolveWithObject: true })
  const { width, channels } = info
  // Row content starts right after page padding (60) + card padding (48) + rows-column
  // marginTop (32); generous band (60px) comfortably covers the one row's ink regardless of
  // label font ascent/descent.
  const yFrom = 60 + 48 + 32
  const yTo = Math.min(yFrom + 60, info.height)
  let rightmostX = -1
  outer: for (let x = width - 1; x >= 0; x--) {
    for (let y = yFrom; y < yTo; y++) {
      const idx = (y * width + x) * channels
      const r = data[idx]
      const g = data[idx + 1]
      const b = data[idx + 2]
      if (!(r > 240 && g > 240 && b > 240)) {
        rightmostX = x
        break outer
      }
    }
  }
  const correction = rightmostX < 0 ? 0 : ROW_LABEL_TARGET_X - rightmostX
  labelCorrectionCache.set(label, correction)
  return correction
}

/** Label pinned to the card's inner right edge, value to the inner left edge. `correction`
 *  comes from `measureLabelCorrection` — this function itself is now pure/sync. */
function row(label: string, value: string | SatoriNode, correction: number): SatoriNode {
  return {
    type: 'div',
    props: {
      style: {
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        paddingTop: 12,
        paddingBottom: 12,
        fontSize: LABEL_FONT_SIZE,
      },
      children: [
        {
          type: 'div',
          props: {
            style: { display: 'flex', flexGrow: 1, flexShrink: 1, fontWeight: 700, color: VALUE_COLOR, justifyContent: 'flex-start' },
            children: value,
          },
        },
        {
          type: 'div',
          props: {
            style: { display: 'flex', flexShrink: 0, width: LABEL_COLUMN_WIDTH, justifyContent: 'flex-end', marginRight: -correction, color: LABEL_COLOR },
            children: p(label),
          },
        },
      ],
    },
  }
}

/**
 * A centred (auto-width) text block, corrected the same way as `row()` — but since the box
 * is not constrained to a fixed width, the probe uses a container wide enough that it never
 * clips the text (confirmed stable across probe widths once the probe exceeds the text's own
 * natural width — the measured gap stops changing). `CARD_WIDTH` is a safe upper bound: no
 * single-line receipt text is wider than the card itself. Per the measured-gap geometry, a
 * centred flex item shifted right by `marginLeft: gap` lands its ink exactly on true centre
 * (the `extra` on the right alone moves the ink's midpoint left by `gap / 2`; a `marginLeft`
 * of the full `gap` shifts the box — and the ink glued to its left edge — right by `gap / 2`
 * to cancel it; verified against the real render, see card 4c report).
 */
async function centredText(text: string, fontSize: number, weight: 400 | 700, fonts: SatoriFont[], extraStyle: Record<string, unknown> = {}): Promise<SatoriNode> {
  const gap = await measureRightGap(text, fontSize, weight, CARD_WIDTH, fonts)
  return {
    type: 'div',
    props: {
      style: { display: 'flex', fontSize, fontWeight: weight, marginLeft: gap, ...extraStyle },
      children: p(text),
    },
  }
}

/** Logo box — ≈2× the original 128px fixture (card 4c item D), aspect kept via `objectFit:
 *  'contain'`; the source asset (`logo-typo-350.png`) is 350×117, so the box is sized to
 *  that aspect rather than a square to avoid a tall empty band around a wide logo. */
const LOGO_WIDTH = 256
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 117) / 350)

/**
 * Renders `node` at a deliberately tall canvas with NO background paint beyond its own
 * content (the root div has no explicit `height`, so it — and its `backgroundColor` —
 * stop exactly where the content does; `ImageResponse`'s own canvas is transparent below
 * that), then finds the last row with any non-transparent pixel. Used to size the real
 * canvas to content (item E, card 4c) instead of a fixed `PAGE_HEIGHT` with an arithmetic
 * guess at Vazirmatn's line-height — a first attempt at the latter (1.28× assumed) under-
 * measured the real render by 117px and clipped the brand bar. Same class of problem as
 * `measureRightGap` above (satori's own layout math isn't introspectable), same fix:
 * render once, read the pixels back.
 *
 * Card 4e item 2: `ImageResponse`'s render cost scales with *canvas area*, not actual
 * content — measured directly (same receipt, same machine): height 3000 → 3441ms, height
 * 1444 (its real content height) → 630ms. The original fixed `overshoot = 3000` was by far
 * the single biggest cost in rendering a receipt, dwarfing every `measureRightGap`/
 * `measureLabelCorrection` probe combined. Starts from a much smaller, still-generous
 * overshoot (comfortably above the current max — 10 rows, subline, longest fixture ≈
 * 1650px) and only pays for a bigger canvas on the rare receipt that actually needs it,
 * by doubling and retrying when the ink reaches the bottom of the current canvas (a sign
 * of possible clipping, not a confirmed real content height).
 */
async function measureContentHeight(node: SatoriNode, width: number, fonts: SatoriFont[]): Promise<number> {
  let overshoot = 2000
  attempts: for (let attempt = 0; attempt < 5; attempt++) {
    const image = new ImageResponse(node as unknown as ConstructorParameters<typeof ImageResponse>[0], { width, height: overshoot, fonts })
    const buf = Buffer.from(await image.arrayBuffer())
    const { data, info } = await sharp(buf).raw().ensureAlpha().toBuffer({ resolveWithObject: true })
    const { width: w, height: h, channels } = info
    for (let y = h - 1; y >= 0; y--) {
      for (let x = 0; x < w; x += 4) {
        if (data[(y * w + x) * channels + 3] > 0) {
          const contentHeight = y + 1
          // Ink within 5px of the canvas bottom could be real content clipped by this
          // overshoot, not its true end — re-render taller instead of risking a cut-off
          // brand bar (the exact bug this whole function exists to avoid).
          if (contentHeight >= overshoot - 5) {
            overshoot *= 2
            continue attempts
          }
          return contentHeight
        }
      }
    }
    return overshoot // fully blank render — nothing to measure
  }
  return overshoot
}

/**
 * Pure satori element tree for the receipt. No I/O — `logoDataUri` and `fonts` are
 * loaded by the caller (route or preview script) and passed in, since only the caller
 * knows whether it is running in dev, the standalone container, or the preview script.
 *
 * Async since the per-string ink-gap correction (see `measureRightGap` above) needs the
 * same `fonts` the final render uses, and a satori render is itself async.
 *
 * The returned node has no explicit root `height` — content-dependent sizing (item E,
 * card 4c: row count, sub-line present or not) is the caller's job via
 * `measureContentHeight`, not this function's; baking a height in here would mean
 * re-running the (expensive-ish) text-correction passes just to re-measure it.
 */
export async function buildReceiptElement(data: ReceiptData, logoDataUri: string, fonts: SatoriFont[]): Promise<SatoriNode> {
  const rowSpecs: Array<[string, string | SatoriNode]> = [
    ['مبلغ سهام', rialAmount(data.totalAmount)],
    ['کارمزد صدور', rialAmount(data.feeAmount)],
    ['جمع کل', rialAmount(data.grandTotal)],
    ['به', p(data.tenantName)],
    ['متعلق به', p(data.holderName)],
    ['تعداد سهم', numberWithUnit(faDigits(data.quantity), 'سهم')],
    ['تاریخ و ساعت', p(toJalaliDateTime(data.paidAt))],
  ]
  if (data.payerCardMask) rowSpecs.push(['از کارت', faDigits(data.payerCardMask)])
  if (data.refNumber) rowSpecs.push(['شماره پیگیری', faDigits(data.refNumber)])
  if (data.trackId) rowSpecs.push(['شناسه تراکنش', faDigits(data.trackId)])

  const [corrections, titleText, sublineText, tenantNameText, sloganText] = await Promise.all([
    Promise.all(rowSpecs.map(([label]) => measureLabelCorrection(label, fonts))),
    centredText('پرداخت موفق', 52, 700, fonts, { color: GREEN }),
    data.status === 'AWAITING_APPROVAL' ? centredText('در انتظار تأیید تعاونی', 26, 400, fonts, { color: GREY_SUBLINE, marginTop: 8 }) : null,
    centredText(data.tenantName, 34, 700, fonts),
    centredText('با هم، برای رفاه همکاران', 28, 400, fonts, { marginTop: 6 }),
  ])
  const rows = rowSpecs.map(([label, value], i) => row(label, value, corrections[i]))

  const titleBlock: SatoriNode = {
    type: 'div',
    props: {
      style: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' },
      children: [
        titleText,
        {
          type: 'div',
          props: {
            style: { display: 'flex', fontSize: 60, fontWeight: 700, color: VALUE_COLOR, marginTop: 24 },
            children: rialAmount(data.grandTotal),
          },
        },
      ],
    },
  }
  if (sublineText) {
    ;(titleBlock.props.children as SatoriNode[]).splice(1, 0, sublineText)
  }

  const card: SatoriNode = {
    type: 'div',
    props: {
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        width: CARD_WIDTH,
        backgroundColor: CARD_BG,
        borderRadius: CARD_RADIUS,
        overflow: 'hidden',
      },
      children: [
        {
          type: 'div',
          props: {
            style: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', padding: 48 },
            children: [
              { type: 'img', props: { src: logoDataUri, width: LOGO_WIDTH, height: LOGO_HEIGHT, style: { display: 'flex', objectFit: 'contain', marginBottom: 16 } } },
              titleBlock,
              {
                type: 'div',
                props: { style: { display: 'flex', flexDirection: 'column', width: '100%', marginTop: 32 }, children: rows },
              },
            ],
          },
        },
        perforation(PAGE_BG, 18),
        brandBar([tenantNameText, sloganText], GREEN, CARD_RADIUS, 200),
      ],
    },
  }

  return {
    type: 'div',
    props: {
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        width: PAGE_WIDTH,
        backgroundColor: PAGE_BG,
        paddingTop: 60,
        fontFamily: 'Vazirmatn',
      },
      children: [card],
    },
  }
}

/**
 * Renders the receipt to a PNG `Buffer`. Loads the font and logo from `publicDir`, builds
 * the element tree once (it's already corrected for Persian text positioning — see
 * `measureRightGap`), measures its real content height (item E, card 4c — no fixed
 * `PAGE_HEIGHT`, no empty band), then renders the final image at that height.
 */
export async function renderReceiptPng(data: ReceiptData, publicDir: string): Promise<Buffer> {
  const fonts = await loadVazirmatn(publicDir)
  const logoDataUri = await dataUri(join(publicDir, 'media/app/logo-typo-350.png'), 'image/png')
  const node = await buildReceiptElement(data, logoDataUri, fonts)
  const height = await measureContentHeight(node, PAGE_WIDTH, fonts)

  const image = new ImageResponse(node as unknown as ConstructorParameters<typeof ImageResponse>[0], {
    width: PAGE_WIDTH,
    height,
    fonts,
  })
  return Buffer.from(await image.arrayBuffer())
}
