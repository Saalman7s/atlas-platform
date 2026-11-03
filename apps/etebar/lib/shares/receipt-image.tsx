/**
 * Builds the «فیش پرداختی» receipt PNG for a Zibal share purchase (PACK.md §"Receipt
 * layout spec", §"Decision", card 4). Pure rendering module — no `db`, no auth, no
 * `next/server`. Takes a `ReceiptData` (see `./receipt.ts`) and produces pixels.
 *
 * Split in two per the card: `buildReceiptElement` is a pure satori element tree (used
 * by both the route and `scripts/receipt-preview.ts`, which has no server to hit), and
 * `renderReceiptPng` wraps it with `ImageResponse` and returns a `Buffer`.
 *
 * `next/og` has no documented `pixelRatio` option in the installed Next (16.2.10) — only
 * `width`/`height`/`fonts`/`emoji`/`debug` — so every dimension below is hand-doubled
 * (card 4 §must: "do not ship a 1× image"). Treat every px value here as already 2×;
 * there is no separate 1× design.
 */
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { fa, faDigits, loadVazirmatn, dataUri, perforation, brandBar, type SatoriNode } from '@atlas/og'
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
const PAGE_HEIGHT = 1520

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
 * Persian/Arabic strings versus what it actually paints — confirmed by rendering each
 * label inside a bordered box and comparing the border's right edge (always correctly
 * flush, `justifyContent: 'flex-end'` positions the *box* correctly) to the right-most
 * ink pixel of the text drawn inside it (always short of the box edge, by an amount that
 * does not correlate with character count — e.g. «به», 2 chars, is short by more than
 * «جمع کل», 6 chars incl. the space). Neither `textAlign` nor `direction: 'rtl'` on the
 * label box changes this (tested on both wrapped and unwrapped text nodes) — satori
 * accepts those style keys but they are no-ops for a non-wrapping single-line run here.
 *
 * The label set is fixed (10 literals, all in this file, never user content), so each is
 * corrected with a `marginRight` pull measured the way above. Re-measure if any string
 * below changes: temporarily add `border: '2px solid red'` to the label `div` below, grep
 * this file's git history for `_tmp_redbox` scripts used to derive these numbers, or just
 * eyeball a cropped render with the Read tool.
 */
const LABEL_RIGHT_CORRECTION_PX: Record<string, number> = {
  'مبلغ سهام': 39,
  'کارمزد صدور': 25,
  'جمع کل': 15,
  به: 18,
  'متعلق به': 44,
  'تعداد سهم': 28,
  'تاریخ و ساعت': 39,
  'از کارت': 15,
  'شماره پیگیری': 58,
  'شناسه تراکنش': 67,
}

/** Label pinned to the card's inner right edge, value to the inner left edge. */
function row(label: string, value: string | SatoriNode): SatoriNode {
  const correction = LABEL_RIGHT_CORRECTION_PX[label] ?? 0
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
        fontSize: 28,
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
            style: { display: 'flex', flexShrink: 0, width: 200, justifyContent: 'flex-end', marginRight: -correction, color: LABEL_COLOR },
            children: p(label),
          },
        },
      ],
    },
  }
}

/**
 * Pure satori element tree for the receipt. No I/O — `logoDataUri` and `fonts` are
 * loaded by the caller (route or preview script) and passed in, since only the caller
 * knows whether it is running in dev, the standalone container, or the preview script.
 */
export function buildReceiptElement(data: ReceiptData, logoDataUri: string): SatoriNode {
  const rows: SatoriNode[] = [
    row('مبلغ سهام', rialAmount(data.totalAmount)),
    row('کارمزد صدور', rialAmount(data.feeAmount)),
    row('جمع کل', rialAmount(data.grandTotal)),
    row('به', p(data.tenantName)),
    row('متعلق به', p(data.holderName)),
    row('تعداد سهم', numberWithUnit(faDigits(data.quantity), 'سهم')),
    row('تاریخ و ساعت', p(toJalaliDateTime(data.paidAt))),
  ]
  if (data.payerCardMask) {
    rows.push(row('از کارت', faDigits(data.payerCardMask)))
  }
  if (data.refNumber) {
    rows.push(row('شماره پیگیری', faDigits(data.refNumber)))
  }
  if (data.trackId) {
    rows.push(row('شناسه تراکنش', faDigits(data.trackId)))
  }

  const titleBlock: SatoriNode = {
    type: 'div',
    props: {
      style: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' },
      children: [
        {
          type: 'div',
          props: {
            style: { display: 'flex', fontSize: 52, fontWeight: 700, color: GREEN, marginLeft: 55 },
            children: p('پرداخت موفق'),
          },
        },
        ...(data.status === 'AWAITING_APPROVAL'
          ? [
              {
                type: 'div',
                props: {
                  style: { display: 'flex', fontSize: 26, color: GREY_SUBLINE, marginTop: 8, marginLeft: 85 },
                  children: p('در انتظار تأیید تعاونی'),
                },
              } as SatoriNode,
            ]
          : []),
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
              { type: 'img', props: { src: logoDataUri, width: 128, height: 128, style: { display: 'flex', objectFit: 'contain', marginBottom: 16 } } },
              titleBlock,
              {
                type: 'div',
                props: { style: { display: 'flex', flexDirection: 'column', width: '100%', marginTop: 32 }, children: rows },
              },
            ],
          },
        },
        perforation(PAGE_BG, 18),
        brandBar(
          [
            { type: 'div', props: { style: { display: 'flex', fontSize: 34, fontWeight: 700, marginLeft: 150 }, children: p(data.tenantName) } },
            { type: 'div', props: { style: { display: 'flex', fontSize: 28, marginTop: 6, marginLeft: 38 }, children: p('با هم، برای رفاه همکاران') } },
          ],
          GREEN,
          CARD_RADIUS,
          200,
        ),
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
        height: PAGE_HEIGHT,
        backgroundColor: PAGE_BG,
        paddingTop: 60,
        fontFamily: 'Vazirmatn',
      },
      children: [card],
    },
  }
}

/** Renders the receipt to a PNG `Buffer`. Loads the font and logo from `publicDir`. */
export async function renderReceiptPng(data: ReceiptData, publicDir: string): Promise<Buffer> {
  const fonts = await loadVazirmatn(publicDir)
  const logoDataUri = await dataUri(join(publicDir, 'media/app/logo-typo-350.png'), 'image/png')
  const tree = buildReceiptElement(data, logoDataUri)

  const image = new ImageResponse(tree as unknown as ConstructorParameters<typeof ImageResponse>[0], {
    width: PAGE_WIDTH,
    height: PAGE_HEIGHT,
    fonts,
  })
  return Buffer.from(await image.arrayBuffer())
}
