// استخراج «اقدام» از جمله‌ی کاربر (VKL-M10): «۲۸ آبان کارشناسی پرونده‌ی فلان را ثبت کن».
// مدل فقط پیشنهاد می‌دهد؛ ثبت واقعی بعد از تأیید کاربر در /api/assistant/action است.
import { chatJson } from './ollama'
import { parseJalaliDateTime, toJalaliYmd, weekdayFa } from './jalali'

export type ActionType = 'task' | 'session'
export type ActionProposal = {
  type: ActionType
  title: string
  caseId: string | null
  caseLabel: string | null
  dateIso: string
  dateLabel: string
  hasTime: boolean
}

type CaseLite = {
  id: string
  caseNumber: string
  subject: string
  client?: { fullName: string } | null
  opposingParty?: string | null
}

/** جمله‌ای که «ثبت/اضافه/یادآوری/بگذار» دارد ⇒ احتمالاً دستور ساخت اقدام است */
export const looksLikeAction = (t: string) =>
  (/(جلسه|قرار|ملاقات)/.test(t) && /(بذار|بگذار|بزار|بذارید|بگذارید|تنظیم|هماهنگ|بچین)/.test(t)) ||
  /(ثبت\s*(کن|کنید|بشه|شود|نما)|اضافه\s*کن|تنظیم\s*(کن|کنید)|(جلسه|قرار|ملاقات)\s*(بذار|بگذار|بزار|هماهنگ\s*کن)|یادآوری\s*(کن|بذار|بگذار)|یادم\s*بنداز|بذار\s*برای|بگذار\s*برای|تو(ی)?\s*تقویم|در\s*تقویم|وقت\s*بگیر)/.test(t)

const fmtFa = (d: Date, withTime: boolean) =>
  new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Asia/Tehran',
  }).format(d)

const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']

// عدد حروفی ۱ تا ۳۱ («بیست و هفت»، «دهم») ⇒ رقم؛ فقط پیش از نام ماه یا بعد از «ساعت» تا «یک جمله»/«جلسه» دست نخورد
const UNITS: Record<string, number> = { یک: 1, دو: 2, سه: 3, چهار: 4, پنج: 5, شش: 6, شیش: 6, هفت: 7, هشت: 8, نه: 9 }
const TEENS: Record<string, number> = {
  ده: 10, یازده: 11, دوازده: 12, سیزده: 13, چهارده: 14, پانزده: 15, پونزده: 15, شانزده: 16, شونزده: 16, هفده: 17, هجده: 18, هیجده: 18, نوزده: 19,
}
const NUM_WORD = `(?:(?:بیست|سی)(?:\\s*و\\s*(?:${Object.keys(UNITS).join('|')}))?|${Object.keys(TEENS).join('|')}|${Object.keys(UNITS).join('|')}|یکم|اول)`
const wordToNum = (w: string) => {
  const p = w.replace(/(ام|م)$/, '').split(/\s*و\s*/)
  const one = (x: string) => (x === 'بیست' ? 20 : x === 'سی' ? 30 : x === 'اول' || x === 'یک' ? 1 : TEENS[x] ?? UNITS[x] ?? NaN)
  return p.reduce((a, x) => a + one(x), 0)
}
export const numberWordsToDigits = (t: string) =>
  t
    .replace(new RegExp(`(^|[^\\u0600-\\u06FF])(${NUM_WORD})(?:ام|م)?(\\s*(?:${MONTHS.join('|')}))`, 'g'), (_m, pre, w, rest) => {
      const n = wordToNum(w)
      return n >= 1 && n <= 31 ? `${pre}${n}${rest}` : _m
    })
    .replace(new RegExp(`(ساعت\\s*)(${NUM_WORD})(?![\\u0600-\\u06FF])`, 'g'), (_m, pre, w) => {
      const n = wordToNum(w)
      return n >= 0 && n <= 24 ? `${pre}${n}` : _m
    })

const norm = (t: string) =>
  numberWordsToDigits(t
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[‌‏ً-ٟ]/g, ' '))

const STOP = new Set(['پرونده', 'آقای', 'خانم', 'شرکت', 'ثبت', 'کن', 'کنید', 'ساعت', 'جلسه', 'برای', 'فردا', 'تقویم', 'دادگاه', 'رسیدگی', 'مهلت', 'آبان', 'آذر', 'دی', 'بهمن'])

export function guessCase<T extends CaseLite>(ref: string, cases: T[]): T | null {
  const r = norm(ref).trim()
  if (!r) return null
  for (const num of r.match(/\d{4,}/g) ?? []) {
    const hit = cases.find((c) => c.caseNumber === num || c.caseNumber.endsWith(num))
    if (hit) return hit
  }
  const words = r.split(/[\s،,.\-:]+/).filter((w) => w.length > 2 && !STOP.has(w))
  let best: T | null = null
  let bestScore = 0
  for (const c of cases) {
    const hay = norm(`${c.subject} ${c.client?.fullName ?? ''} ${c.opposingParty ?? ''}`)
    const score = words.filter((w) => hay.includes(w)).length
    if (score > bestScore) {
      best = c
      bestScore = score
    }
  }
  return bestScore > 0 ? best : null
}

/** پرونده‌ای که کاربر صریحاً نام برده؛ بی «پرونده»/شماره‌ی پرونده در جمله ⇒ null (حدس از کلمات عام نه).
 *  تطبیق قطعی روی عبارت بعد از «پرونده» اول؛ ردیف انتخابی مدل فقط آخرین چاره (مدل کوچک ردیف را اشتباه می‌گیرد) */
export function explicitCase<T extends CaseLite>(text: string, cases: T[], modelRef = '', modelIdx = 0): T | null {
  const t = norm(text)
  for (const num of t.match(/\d{4,}/g) ?? []) {
    const hit = cases.find((c) => c.caseNumber === num || c.caseNumber.endsWith(num))
    if (hit) return hit
  }
  const at = t.indexOf('پرونده')
  if (at < 0) return null
  return (
    guessCase(t.slice(at + 'پرونده'.length), cases) ??
    guessCase(modelRef, cases) ??
    (modelIdx >= 1 && modelIdx <= cases.length ? cases[modelIdx - 1] : null)
  )
}

/** «امروز/فردا/پس فردا» یا نام روز هفته (نزدیک‌ترین آینده، ۱ تا ۷ روز) ⇒ Date؛ نبود ⇒ null. ورودی norm شده */
export function relativeDay(t: string, now = new Date()): Date | null {
  const at = (n: number) => new Date(now.getTime() + n * 86400_000)
  if (/پس\s*فردا/.test(t)) return at(2)
  if (/فردا/.test(t)) return at(1)
  if (/امروز/.test(t)) return at(0)
  const names = Array.from({ length: 7 }, (_, i) => ({ n: i + 1, name: norm(weekdayFa(at(i + 1))).trim() }))
    .sort((a, b) => b.name.length - a.name.length)
  // «پنج شنبه»/«سه‌شنبه»/«سه شنبه» همه به شکل بی‌فاصله؛ مرز کلمه لازم است («جلسه شنبه» ≠ «سه‌شنبه»)
  const tt = ` ${t.replace(/\s+/g, ' ').replace(/(^|[^\u0600-\u06FF])(یک|دو|سه|چهار|پنج)\s+شنبه/g, '$1$2شنبه')} `
  for (const { n, name } of names) {
    if (new RegExp(`[^\\u0600-\\u06FF]${name.replace(/ /g, '')}[^\\u0600-\\u06FF]`).test(tt)) return at(n)
  }
  return null
}

/** جمله‌ی اصلاح/پیگیری («میگم ۲۷ آبان»، «بده تسکش را ثبت کنم»، «ساعت ۱۰ باشه») */
const hasDate = (t: string) => {
  const n = norm(t)
  return new RegExp(`\\d{1,2}\\s*(${MONTHS.join('|')})`).test(n) || /ساعت\s*\d/.test(n) || relativeDay(n) !== null
}
const looksLikeFollowUp = (t: string) => {
  const n = norm(t)
  return (
    hasDate(t) ||
    /(تسک|ثبتش|ثبت\s*کن|بده|درست\s*کن|اصلاح|عوض\s*کن|تاریخ|اشتباه)/.test(n)
  )
}

/**
 * متنی که باید به اقدام تبدیل شود، یا null. پیام آخر خودش دستور است ⇒ همان.
 * پیام آخر اصلاح/پیگیری است و در ۶ پیام اخیر کاربر یک دستور اقدام داده ⇒ آن دستور + پیام آخر
 * (تاریخ/ساعتِ آخر برنده است). گفت‌وگوی prod سعید ۱۴۰۵/۰۸/۲۱: «میگم ۲۷ آبان» به گپ عادی می‌رفت (VKL-M11).
 */
export function actionTextFrom(history: { role: string; content: string }[]): string | null {
  const last = history[history.length - 1]?.content ?? ''
  const isAction = looksLikeAction(last)
  if (isAction && hasDate(last)) return last
  if (!isAction && !looksLikeFollowUp(last)) return null
  const earlier = history.slice(-7, -1).filter((m) => m.role === 'user').reverse().find((m) => looksLikeAction(m.content))
  return earlier ? `${earlier.content}\n${last}` : isAction ? last : null
}

export async function extractAction(text: string, cases: CaseLite[]): Promise<ActionProposal | null> {
  const now = new Date()
  const days = Array.from({ length: 21 }, (_, i) => new Date(now.getTime() + i * 86400_000))
    .map((d, i) => `${i === 0 ? 'امروز' : i === 1 ? 'فردا' : weekdayFa(d)}: ${toJalaliYmd(d)}`)
    .join('\n')
  const caseList = cases
    .slice(0, 60)
    .map((c, i) => `${i + 1}. ${c.caseNumber} | ${c.subject}${c.client ? ` | موکل: ${c.client.fullName}` : ''}`)
    .join('\n')

  const system = [
    'تو دستور کاربر (وکیل) را به یک اقدام ساختاریافته تبدیل می‌کنی. فقط JSON بده با این کلیدها:',
    '{"action": "task" | "session" | "none", "title": string, "caseIndex": number, "caseRef": string, "date": "YYYY/MM/DD" شمسی, "time": "HH:MM" یا null}',
    '- "session" فقط وقتی کاربر صریحاً جلسه‌ی دادگاه/رسیدگی/دادرسی یک پرونده را ثبت می‌کند. بقیه (جلسه/قرار/ملاقات عادی، کارشناسی، تجدیدنظر، لایحه، تماس، پیگیری، مهلت) "task" است.',
    '- جلسه یا قرار ممکن است هیچ پرونده‌ای نداشته باشد؛ دنبال پرونده نگرد.',
    '- title: عنوان کوتاه فارسی اقدام، مثل «ثبت تجدیدنظرخواهی» یا «جلسه‌ی کارشناسی»، بی تاریخ.',
    '- caseIndex: فقط اگر کاربر صریحاً کلمه‌ی «پرونده» یا شماره‌ی پرونده را گفته، شماره‌ی ردیف آن از فهرست زیر؛ وگرنه 0. caseRef: عبارتی که کاربر برای پرونده گفته.',
    '- date: تاریخ شمسی کامل. اگر سال نگفته 1405. برای «فردا»، «شنبه» و مانند آن از جدول روزها استفاده کن.',
    '- اگر دستور ساخت اقدام نیست، action را "none" بگذار.',
    '',
    'جدول روزها:',
    days,
    '',
    'پرونده‌ها:',
    caseList,
  ].join('\n')

  const out = await chatJson<{
    action?: string
    title?: string
    caseIndex?: number
    caseRef?: string
    date?: string
    time?: string | null
  }>([
    { role: 'system', content: system },
    { role: 'user', content: text },
  ])
  if (!out || (out.action !== 'task' && out.action !== 'session') || !out.date) return null
  // «۵ آذر» و «ساعت ۱۰» را از خود جمله می‌خوانیم؛ مدل فقط برای «فردا/شنبه» لازم است
  const t = norm(text)
  // آخرین «روز ماه» در متن برنده است: اصلاح کاربر («میگم ۲۷ آبان») بعد از درخواست اول می‌آید.
  // (?<!\d): در «۱۴۰۵ آبان ۵» دو رقم آخر سال روز خوانده نشود (VKL-M11، گفت‌وگوی prod سعید)
  const md = [...t.matchAll(new RegExp(`(?<!\\d)(\\d{1,2})\\s*(${MONTHS.join('|')})(?:\\s*(?:ماه)?\\s*(\\d{4}))?`, 'g'))].pop()
  let dateStr = String(out.date).trim()
  if (md) dateStr = `${md[3] ?? toJalaliYmd(new Date()).slice(0, 4)}/${MONTHS.indexOf(md[2]) + 1}/${md[1]}`
  // «امروز/فردا/پس‌فردا/شنبه…» را هم قطعی حساب می‌کنیم — gemma3 روز هفته را گاهی یک هفته جابه‌جا می‌گیرد (VKL-M11)
  else {
    const rel = relativeDay(t)
    if (rel) dateStr = toJalaliYmd(rel)
  }
  const tm = [...t.matchAll(/ساعت\s*(\d{1,2})(?:[:٫.](\d{2}))?/g)].pop()
  let timeStr = out.time && /\d{1,2}:\d{2}/.test(out.time) ? out.time : null
  if (tm) timeStr = `${tm[1]}:${tm[2] ?? '00'}`
  const hasTime = Boolean(timeStr)
  const date = parseJalaliDateTime(dateStr, timeStr)
  if (!date) return null

  // پرونده فقط وقتی کاربر صریحاً نام برد (کلمه‌ی «پرونده» یا شماره‌ی آن) — جلسه/قرار ممکن است بی‌پرونده باشد (VKL-M11)
  const c = explicitCase(text, cases, out.caseRef || '', Number(out.caseIndex) || 0)
  const courtWords = /(دادگاه|رسیدگی|دادرسی)/.test(text)
  const type: ActionType = (out.action === 'session' || courtWords) && c ? 'session' : 'task'

  return {
    type,
    title: (out.title || '').replace(/\s*(تنظیم|هماهنگی|ثبت)$/, '').trim() || (type === 'session' ? 'جلسه‌ی رسیدگی' : /جلسه|قرار|ملاقات/.test(text) ? 'جلسه' : 'اقدام'),
    caseId: c?.id ?? null,
    caseLabel: c ? `${c.caseNumber} — ${c.subject}${c.client ? ` (${c.client.fullName})` : ''}` : null,
    dateIso: date.toISOString(),
    dateLabel: fmtFa(date, hasTime),
    hasTime,
  }
}
