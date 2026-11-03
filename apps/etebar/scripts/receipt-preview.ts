/**
 * Preview script for the receipt PNG (card 4, docs/etebar/tasks/payment-receipt/cards/04.md).
 * Renders from an inline fixture — no database, no dev server, no route hit. Lets a
 * reviewer see the receipt without running the app.
 *
 * اجرا: cd apps/etebar && npx tsx scripts/receipt-preview.ts /tmp/receipt.png
 */
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { renderReceiptPng } from '../lib/shares/receipt-image'
import type { ReceiptData } from '../lib/shares/receipt'

const outPath = process.argv[2]
if (!outPath) {
  console.error('usage: npx tsx scripts/receipt-preview.ts <output-png-path>')
  process.exit(1)
}

// نام «زهره شاکری» عمداً انتخاب شده — یکی از جفت‌واژه‌هایی که بدون `fa()` در satori به هم
// می‌چسبند («شاکریزهره»)؛ رندر درست این فیش یعنی رفع نقص هم محک زده شده، نه فقط فرض شده.
const fixture: ReceiptData = {
  tenantName: 'تعاونی مصرف کارکنان آتیلیس',
  holderName: 'زهره شاکری',
  quantity: 20,
  unitPrice: 1_000_000,
  feeAmount: 500_000,
  totalAmount: 20_000_000,
  grandTotal: 20_500_000,
  paidAt: new Date('2026-10-12T09:15:00+03:30'),
  refNumber: '987654321',
  trackId: '123456789',
  payerCardMask: '603799******1234',
  status: 'AWAITING_APPROVAL',
  membershipNumber: null,
}

async function main() {
  const publicDir = join(process.cwd(), 'public')
  const buf = await renderReceiptPng(fixture, publicDir)
  await writeFile(outPath, buf)
  console.log(`OK png ${buf.length} bytes -> ${outPath}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
