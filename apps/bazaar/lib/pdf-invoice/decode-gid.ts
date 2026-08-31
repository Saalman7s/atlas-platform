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
  811: 'ژ', // ۱۴۰۵/۰۶/۰۹ — از دو بافت مستقل: «ما‹۸۱۱›یک»=ماژیک و «‹۸۱۱›له ای»=ژله‌ای
  817: 'گ',
  818: 'گ', // شکل دیگر گ — از بافت «آبرنگ ۶رنگ» کشف شد
  819: 'گ',
  820: 'گ',
}

/**
 * حروف لاتین — کشف‌شده در ۱۴۰۵/۰۶/۰۹.
 *
 * تا آن روز هر حرف لاتین به `�` تبدیل می‌شد و ۱۸ ردیف از ۱۷۳ ردیف نمونه نامشان
 * ناقص می‌آمد («قمقمه نشکن ���� ���»). GIDها ترتیب استاندارد گلیف مکینتاش را
 * دنبال می‌کنند — همان ترتیبی که ۱۹..۲۸ را ارقام ۰..۹ و ۲۹ را «:» می‌کند و از قبل
 * در همین فایل تأیید شده بود. ادامه‌اش: ۳۶..۶۱ = A..Z و ۶۸..۹۳ = a..z.
 *
 * راستی‌آزمایی روی خود فاکتورها، نه حدس: «ام کیو ‹۵۲›‹۴۸›» دقیقاً «MQ» درمی‌آید
 * (همان چیزی که متن فارسی کنارش تلفظ کرده)، و «قمقمه نشکن ‹۸۵›‹۶۸›‹۸۷›‹۵۴›
 * ‹۸۰›‹۸۵›‹۳۶›» دقیقاً «Star Arm» — یک برند واقعی قمقمه.
 */
function decodeLatin(gid: number): string | null {
  if (gid >= 36 && gid <= 61) return String.fromCharCode(65 + (gid - 36))  // A..Z
  if (gid >= 68 && gid <= 93) return String.fromCharCode(97 + (gid - 68))  // a..z
  // چند نشانهٔ بین دو بازه، طبق همان ترتیب استاندارد
  const between: Record<number, string> = { 62: '[', 63: '\\', 64: ']', 65: '^', 66: '_', 67: '`' }
  return between[gid] ?? null
}

function decodeGid(gid: number): string {
  if (gid in PERSIAN_PRIVATE_GLYPHS) return PERSIAN_PRIVATE_GLYPHS[gid]
  if (gid in FIXED_GLYPHS) return FIXED_GLYPHS[gid]
  if (gid >= 19 && gid <= 28) return String(gid - 19)
  const latin = decodeLatin(gid)
  if (latin !== null) return latin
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

/**
 * کاراکترهایی که در متن راست‌به‌چپ یک «جزیرهٔ چپ‌به‌راست» می‌سازند: ارقام، جداکننده‌ها،
 * و — از ۱۴۰۵/۰۶/۰۹ — حروف لاتین.
 *
 * ⚠️ تا آن روز حروف لاتین این‌جا نبودند، پس معکوس‌سازی سراسری آن‌ها را هم برمی‌گرداند
 * و نام‌ها وارونه ثبت می‌شد: «قمقمه نشکن ratS mrA» به‌جای «Star Arm»، و
 * «ماشین حساب orp-821ZR» به‌جای «pro-821RZ». تا وقتی رمزگشای لاتین وجود نداشت این
 * دیده نمی‌شد چون همهٔ آن حروف به `�` تبدیل می‌شدند.
 */
const LTR_RUN_CHARS = new Set(
  '0123456789/.,:;-_[]^`\\'.split('').concat(
    Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)), // A..Z
    Array.from({ length: 26 }, (_, i) => String.fromCharCode(97 + i)), // a..z
  ),
)

/**
 * متن فارسی در این PDF به ترتیب دیداری (راست‌به‌چپ، معکوسِ ترتیب خواندن) نوشته
 * شده. کل رشته را معکوس می‌کنیم، بعد هر بازهٔ پیوستهٔ چپ‌به‌راست (رقم/لاتین/جداکننده)
 * را دوباره معکوس می‌کنیم تا به ترتیب خواندن درست برگردد.
 */
export function fixBidi(raw: string): string {
  const rev = Array.from(raw).reverse()
  const out: string[] = []
  let i = 0
  while (i < rev.length) {
    if (LTR_RUN_CHARS.has(rev[i])) {
      let j = i
      while (j < rev.length && LTR_RUN_CHARS.has(rev[j])) j++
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
