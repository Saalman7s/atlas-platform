// تبدیل شمسی ↔ میلادی برای دستیار (الگوریتم jdf). ایران از ۱۴۰۱ ساعت تابستانی ندارد ⇒ UTC+03:30.
const IRAN_OFFSET_MIN = 210

export function jalaliToGregorian(jy: number, jm: number, jd: number): [number, number, number] {
  jy += 1595
  let days = -355668 + 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186)
  let gy = 400 * Math.floor(days / 146097)
  days %= 146097
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524)
    days %= 36524
    if (days >= 365) days++
  }
  gy += 4 * Math.floor(days / 1461)
  days %= 1461
  if (days > 365) {
    gy += Math.floor((days - 1) / 365)
    days = (days - 1) % 365
  }
  let gd = days + 1
  const leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0
  const months = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  let gm = 0
  while (gm < 12 && gd > months[gm]) gd -= months[gm++]
  return [gy, gm + 1, gd]
}

/** «1405/08/28» + «10:30» (ساعت تهران) ⇒ Date؛ نامعتبر ⇒ null */
export function parseJalaliDateTime(date: string, time?: string | null): Date | null {
  const m = date
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/)
  if (!m) return null
  const [jy, jm, jd] = [Number(m[1]), Number(m[2]), Number(m[3])]
  if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return null
  const [gy, gm, gd] = jalaliToGregorian(jy, jm, jd)
  const t = (time || '').replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).match(/^(\d{1,2}):(\d{2})$/)
  const h = t ? Number(t[1]) : 9
  const min = t ? Number(t[2]) : 0
  return new Date(Date.UTC(gy, gm - 1, gd, h, min) - IRAN_OFFSET_MIN * 60_000)
}

/** Date ⇒ «1405/08/21» (ارقام لاتین) به وقت تهران */
export function toJalaliYmd(d: Date): string {
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Tehran',
  }).formatToParts(d)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return `${get('year')}/${get('month')}/${get('day')}`
}

export const weekdayFa = (d: Date) => new Intl.DateTimeFormat('fa-IR', { weekday: 'long', timeZone: 'Asia/Tehran' }).format(d)
