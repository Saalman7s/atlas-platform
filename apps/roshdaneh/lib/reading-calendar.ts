// ReadingDay is a database DATE. Encode the Tehran civil date at UTC midnight.
const civilDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tehran' })
const dayOfMonth = new Intl.DateTimeFormat('en-US-u-ca-persian', { day: 'numeric', timeZone: 'Asia/Tehran' })

export function readingCalendar(now = new Date()) {
  const today = new Date(civilDay.format(now) + 'T00:00:00Z')
  const start = new Date(today)
  start.setUTCDate(start.getUTCDate() - Number(dayOfMonth.format(now)) + 1)
  return { today, start }
}
