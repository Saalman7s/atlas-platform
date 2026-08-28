import { PDFDocument, PDFRawStream, PDFArray, decodePDFRawStream } from 'pdf-lib'
import { decodeHexRun, finalizeCellText } from './decode-gid'

export interface InvoiceCell {
  page: number
  x: number
  y: number
  w: number
  h: number
  text: string
}

interface RawRun {
  rect: [number, number, number, number] | null
  tdY: number
  hex: string
}

// هر بلوک q...Q حداکثر یک re (کادر برش = کادر سلول جدول) دارد؛ بین برش و متن
// ممکن است دستورهای رسم خط جدول (RG/d/w/m/l/S) هم بیاید که نادیده گرفته می‌شوند.
const BLOCK_RE = /q\r?\n([\s\S]*?)Q\r?\n/g
const RECT_RE = /([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) re/
const TD_TJ_RE = /([\d.-]+) ([\d.-]+) Td\s*<([0-9A-Fa-f]+)>\s*Tj/g
// عملگر TJ آرایه‌ای: [ <hex1> n <hex2> ... ] TJ — رشته‌های هگز را به هم می‌چسبانیم،
// اعداد فاصله‌گذاری (kerning) را نادیده می‌گیریم.
const TD_TJARR_RE = /([\d.-]+) ([\d.-]+) Td\s*\[((?:[^\]])*)\]\s*TJ/g
const HEX_IN_ARRAY_RE = /<([0-9A-Fa-f]+)>/g

function extractRunsFromBlock(block: string): { tdY: number; hex: string }[] {
  const runs: { tdY: number; hex: string }[] = []
  for (const m of block.matchAll(TD_TJ_RE)) {
    runs.push({ tdY: parseFloat(m[2]), hex: m[3] })
  }
  for (const m of block.matchAll(TD_TJARR_RE)) {
    const hex = Array.from(m[3].matchAll(HEX_IN_ARRAY_RE))
      .map((h) => h[1])
      .join('')
    if (hex) runs.push({ tdY: parseFloat(m[2]), hex })
  }
  return runs
}

function extractRawRuns(content: string): RawRun[] {
  const runs: RawRun[] = []
  for (const bm of content.matchAll(BLOCK_RE)) {
    const block = bm[1]
    const rectM = block.match(RECT_RE)
    const rect: [number, number, number, number] | null = rectM
      ? [parseFloat(rectM[1]), parseFloat(rectM[2]), parseFloat(rectM[3]), parseFloat(rectM[4])]
      : null
    for (const r of extractRunsFromBlock(block)) {
      runs.push({ rect, tdY: r.tdY, hex: r.hex })
    }
  }
  return runs
}

async function getPageContentText(doc: PDFDocument, pageIndex: number): Promise<string> {
  const page = doc.getPages()[pageIndex]
  const contents = page.node.Contents()
  if (!contents) return ''
  const parts: Uint8Array[] = []
  if (contents instanceof PDFRawStream) {
    parts.push(decodePDFRawStream(contents).decode())
  } else if (contents instanceof PDFArray) {
    for (let i = 0; i < contents.size(); i++) {
      const ref = contents.get(i)
      const obj = doc.context.lookup(ref)
      if (obj instanceof PDFRawStream) parts.push(decodePDFRawStream(obj).decode())
    }
  }
  const total = parts.reduce((n, p) => n + p.length, 0)
  const merged = new Uint8Array(total)
  let offset = 0
  for (const p of parts) {
    merged.set(p, offset)
    offset += p.length
  }
  return Buffer.from(merged).toString('latin1')
}

/**
 * تمام سلول‌های متنی هر صفحهٔ PDF را استخراج می‌کند. سلول = کادر برش (re) یکسان؛
 * اگر متن یک سلول به چند خط سرریز شده باشد (چند Td/Tj با یک re)، همه را قبل از
 * رمزگشایی نهایی به‌ترتیب y نزولی (بالا به پایین) به هم می‌چسبانیم — چون معکوس‌سازی
 * bidi باید روی متن کامل سلول انجام شود، نه تکه‌تکه.
 */
export async function extractInvoiceCells(pdfBytes: Uint8Array | Buffer): Promise<InvoiceCell[]> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true, updateMetadata: false })
  const cells: InvoiceCell[] = []

  for (let pageIndex = 0; pageIndex < doc.getPageCount(); pageIndex++) {
    const content = await getPageContentText(doc, pageIndex)
    const runs = extractRawRuns(content)

    const byRect = new Map<string, { rect: [number, number, number, number]; parts: { y: number; raw: string }[] }>()
    for (const run of runs) {
      if (!run.rect) continue
      const key = run.rect.map((n) => n.toFixed(1)).join(',')
      let entry = byRect.get(key)
      if (!entry) {
        entry = { rect: run.rect, parts: [] }
        byRect.set(key, entry)
      }
      entry.parts.push({ y: run.tdY, raw: decodeHexRun(run.hex) })
    }

    for (const { rect, parts } of byRect.values()) {
      const raw = parts
        .sort((a, b) => b.y - a.y)
        .map((p) => p.raw)
        .join('')
      cells.push({
        page: pageIndex,
        x: rect[0],
        y: rect[1],
        w: rect[2],
        h: rect[3],
        text: finalizeCellText(raw),
      })
    }
  }

  return cells
}
