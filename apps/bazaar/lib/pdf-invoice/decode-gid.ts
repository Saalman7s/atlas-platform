import { normalizePersianText } from '@atlas/persian-text'

/**
 * جدول رمزگشایی glyph ID خام فونت Identity-H فاکتورهای PDF فروشنده — استخراج و
 * راستی‌آزمایی‌شده روی docs/bazaar/samples (رابطهٔ مقدار × قیمت = مبلغ در همهٔ
 * ردیف‌های هر دو نمونه برقرار است، بنگرید apps/bazaar/lib/pdf-invoice/verify.ts).
 *
 * pdftotext و PyMuPDF روی این فایل‌ها دادهٔ غلط می‌دهند چون جدول ToUnicode فونت
 * خراب و غیریک‌به‌یک است — این جدول آن را دور می‌زند و مستقیم از GID می‌خواند.
 *
 * حروف فارسیِ پ چ ژ گ در بلاک Arabic Presentation Forms یونیکد وجود ندارند؛ این
 * فونت آن‌ها را در محدودهٔ اختصاصی ۷۹۹–۸۲۵ گذاشته. 799 و 818 با تشخیص از روی متن
 * اطراف (نه در سند اصلی) کشف و به جدول اضافه شدند.
 *
 * سند چند زیرمجموعهٔ فونت مستقل دارد (F0..F12 در Resources هر صفحه)؛ همان کاراکتر
 * می‌تواند در زیرمجموعه‌های مختلف GID متفاوت داشته باشد (دقیقاً مثل 799 در برابر 801
 * برای پ). GID 14 هم یک نمونهٔ دیگر از همین است — نسخهٔ دیگری از «/» (که در محدودهٔ
 * اصلی GID 18 است)، از روی الگوی پایانی ثابت «-//» در ده‌ها ردیف کشف شد.
 * GID 11 و 12 هم از عنوان تکراری «صورت حساب (شرکت/آقای):» در سرصفحهٔ هر دو فایل کشف شدند.
 */
const FIXED_GLYPHS: Record<number, string> = {
  3: ' ',
  11: ')',
  12: '(',
  13: '×', // «75×75» در ابعاد محصول
  14: '/', // زیرمجموعهٔ فونت دیگر — همان معنای GID 18
  15: ',',
  16: '-',
  17: '.',
  18: '/',
  29: ':',
  30: ';',
  752: '', // کشیده (ـ) — دور ریخته می‌شود
}

const PERSIAN_PRIVATE_GLYPHS: Record<number, string> = {
  799: 'پ', // شکل دیگر پ — از بافت «تاریخ چاپ» کشف شد
  801: 'پ',
  808: 'چ', // شکل دیگر چ — از بافت «ظرف غذا لانچ‌باکس» کشف شد
  809: 'چ',
  813: 'ک',
  814: 'ک',
  815: 'ک',
  816: 'ک',
  817: 'گ',
  818: 'گ', // شکل دیگر گ — از بافت «آبرنگ ۶رنگ» کشف شد
  819: 'گ',
  820: 'گ',
}

function decodeGid(gid: number): string {
  if (gid in PERSIAN_PRIVATE_GLYPHS) return PERSIAN_PRIVATE_GLYPHS[gid]
  if (gid in FIXED_GLYPHS) return FIXED_GLYPHS[gid]
  if (gid >= 19 && gid <= 28) return String(gid - 19)
  if (gid >= 0x370) {
    // Arabic Presentation Forms-B — بعداً NFKC + normalizePersianText حروف را یکسان می‌کند
    return String.fromCharCode(gid + 0xfb00)
  }
  return '�' // GID ناشناخته — عمداً قابل‌مشاهده می‌ماند تا در پیش‌نمایش دیده شود
}

export function decodeHexRun(hex: string): string {
  let out = ''
  for (let i = 0; i + 4 <= hex.length; i += 4) {
    const gid = parseInt(hex.slice(i, i + 4), 16)
    out += decodeGid(gid)
  }
  return out
}

const BIDI_NEUTRAL = new Set('0123456789/.,:;-'.split(''))

/**
 * متن فارسی در این PDF به ترتیب دیداری (راست‌به‌چپ، معکوسِ ترتیب خواندن) نوشته
 * شده. کل رشته را معکوس می‌کنیم، بعد هر بازهٔ پیوستهٔ رقم/جداکننده را دوباره
 * معکوس می‌کنیم تا اعداد (که نباید معکوس شوند) به ترتیب درست برگردند.
 */
export function fixBidi(raw: string): string {
  const rev = Array.from(raw).reverse()
  const out: string[] = []
  let i = 0
  while (i < rev.length) {
    if (BIDI_NEUTRAL.has(rev[i])) {
      let j = i
      while (j < rev.length && BIDI_NEUTRAL.has(rev[j])) j++
      out.push(...rev.slice(i, j).reverse())
      i = j
    } else {
      out.push(rev[i])
      i++
    }
  }
  return out.join('')
}

/** برای متن خام ازپیش‌ادغام‌شدهٔ یک سلول (چند Tj که به یک سلول جدول تعلق دارند). */
export function finalizeCellText(raw: string): string {
  return normalizePersianText(fixBidi(raw).normalize('NFKC'))
}

export function decodeInvoiceText(hex: string): string {
  return finalizeCellText(decodeHexRun(hex))
}
