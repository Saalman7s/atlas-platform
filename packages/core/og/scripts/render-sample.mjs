#!/usr/bin/env node
// Acceptance test for `@atlas/og` (docs/etebar/tasks/payment-receipt/cards/01.md).
// Run from the repo root:
//   node packages/core/og/scripts/render-sample.mjs /tmp/og-sample.png
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { ImageResponse } from 'next/og.js'
import { fa, faDigits, loadVazirmatn, perforation, brandBar } from '../src/index.ts'

const outPath = process.argv[2]
if (!outPath) {
  console.error('usage: node render-sample.mjs <output-png-path>')
  process.exit(1)
}

const joined = fa('همراه شما')
if (!joined.includes(' ') || joined.includes(' ')) {
  throw new Error(`fa() did not fix the word-join defect: ${JSON.stringify(joined)}`)
}
console.log('OK fa')

const digits = faDigits('1,234')
if (digits !== '۱٬۲۳۴') {
  throw new Error(`faDigits() mismatch: ${JSON.stringify(digits)}`)
}
console.log('OK faDigits')

// `apps/etebar/public` is the real asset source for the Vazirmatn font
// files (`public/fonts/vazirmatn/ttf/`) — reused here rather than shipping a
// second copy just for this sample.
const publicDir = fileURLToPath(new URL('../../../../apps/etebar/public', import.meta.url))
const fonts = await loadVazirmatn(publicDir)

const tree = {
  type: 'div',
  props: {
    style: {
      display: 'flex',
      flexDirection: 'column',
      width: '100%',
      height: '100%',
      backgroundColor: '#f1f5f9',
      fontFamily: 'Vazirmatn',
    },
    children: [
      {
        type: 'div',
        props: {
          style: {
            display: 'flex',
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 28,
            fontWeight: 700,
            color: '#16a34a',
          },
          children: fa('پرداخت موفق'),
        },
      },
      perforation('#f1f5f9'),
      brandBar(fa('با هم، برای رفاه همکاران'), '#16a34a', 14),
    ],
  },
}

const image = new ImageResponse(tree, { width: 440, height: 300, fonts })
const buf = Buffer.from(await image.arrayBuffer())
await writeFile(outPath, buf)
console.log(`OK png ${buf.length}`)
