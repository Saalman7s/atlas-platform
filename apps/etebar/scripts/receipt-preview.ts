/**
 * Preview script for the receipt PNG (card 4, docs/etebar/tasks/payment-receipt/cards/04.md).
 * Renders from an inline fixture — no database, no dev server, no route hit. Lets a
 * reviewer see the receipt without running the app.
 *
 * اجرا: cd apps/etebar && npx tsx scripts/receipt-preview.ts /tmp/receipt.png
 *
 * Produces two files:
 *   <out>            — AWAITING_APPROVAL, card mask shown, grey «در انتظار تأیید» sub-line
 *   <out-stem>-paid.png — PAID, card number row omitted, no sub-line (card 4d)
 */
import { writeFile } from 'node:fs/promises'
import { join, extname, basename, dirname } from 'node:path'
import { renderReceiptPng } from '../lib/shares/receipt-image'
import type { ReceiptData } from '../lib/shares/receipt'

const outPath = process.argv[2]
if (!outPath) {
  console.error('usage: npx tsx scripts/receipt-preview.ts <output-png-path>')
  process.exit(1)
}

/** Derive <stem>-paid.png from <stem>.png (or <stem>-paid<ext> for any ext). */
function paidPath(p: string): string {
  const ext = extname(p)
  const base = basename(p, ext)
  return join(dirname(p), `${base}-paid${ext}`)
}

// نام «زهره شاکری» عمداً انتخاب شده — یکی از جفت‌واژه‌هایی که بدون `fa()` در satori به هم
// می‌چسبند («شاکریزهره»)؛ رندر درست این فیش یعنی رفع نقص هم محک زده شده، نه فقط فرض شده.
//
// کارمزد ۹۲۸٬۰۰۰ ریال (Q7 — PACK «Answers — Saeed (ETB-M13)»): جمع کل = ۲۰٬۰۰۰٬۰۰۰ + ۹۲۸٬۰۰۰ = ۲۰٬۹۲۸٬۰۰۰
const fixtureBase = {
  tenantName: 'تعاونی مصرف کارکنان آتیلیس',
  holderName: 'زهره شاکری',
  quantity: 20,
  unitPrice: 1_000_000,
  feeAmount: 928_000,
  totalAmount: 20_000_000,
  grandTotal: 20_928_000,
  paidAt: new Date('2026-10-12T09:15:00+03:30'),
  refNumber: '987654321',
  trackId: '123456789',
  membershipNumber: null,
} satisfies Omit<ReceiptData, 'payerCardMask' | 'status'>

const fixtureAwaiting: ReceiptData = {
  ...fixtureBase,
  payerCardMask: '603799******1234',
  status: 'AWAITING_APPROVAL',
}

// PAID: card number row omitted (payerCardMask null), no grey sub-line (card 4d §must 2)
const fixturePaid: ReceiptData = {
  ...fixtureBase,
  payerCardMask: null,
  status: 'PAID',
}

async function renderTimed(label: string, data: ReceiptData, publicDir: string): Promise<Buffer> {
  const t0 = performance.now()
  const buf = await renderReceiptPng(data, publicDir)
  const ms = Math.round(performance.now() - t0)
  const warn = ms > 3_000 ? ' ⚠ > 3 s' : ''
  console.log(`render ${label}: ${ms} ms${warn}  (${buf.length} bytes)`)
  return buf
}

async function main() {
  const publicDir = join(process.cwd(), 'public')

  // card 4e item 2: measureRightGap/measureLabelCorrection are memoised in module-level
  // Maps keyed by label/probe text — render the SAME receipt twice, first thing (before
  // anything else has warmed the caches), to show genuine cold vs. warm cost. The 1st
  // render's buffer is also what gets written out below, so this isn't throwaway work.
  console.log('--- cache warm-up: same receipt rendered twice ---')
  const bufAwaiting = await renderTimed('AWAITING_APPROVAL (1st, cold cache)', fixtureAwaiting, publicDir)
  await renderTimed('AWAITING_APPROVAL (2nd, warm cache)', fixtureAwaiting, publicDir)

  await writeFile(outPath, bufAwaiting)
  console.log(`OK  ${outPath}`)

  const paidOut = paidPath(outPath)
  const bufPaid = await renderTimed('PAID', fixturePaid, publicDir)
  await writeFile(paidOut, bufPaid)
  console.log(`OK  ${paidOut}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
