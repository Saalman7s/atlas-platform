// Personal growth model ported from /home/salman/Desktop/roshdaneh (Flutter)
// lib/features/growth/domain/growth.dart. Sample data is used until a backend
// /growth endpoint is wired up.

export type XpKind = 'dailyReading' | 'challengeDay' | 'content' | 'other'

export const XP_KIND_LABELS: Record<XpKind, string> = {
  dailyReading: 'مطالعه روزانه',
  challengeDay: 'چالش‌ها',
  content: 'محتوا',
  other: 'سایر',
}

export interface LevelInfo {
  level: number
  inLevel: number
  needed: number
  remaining: number
  progress: number
}

export function levelThreshold(level: number): number {
  return 100 * (level - 1) + 10 * (level - 1) * (level - 2)
}

export function levelInfoFromXp(xp: number): LevelInfo {
  const total = xp < 0 ? 0 : xp
  let level = 1
  while (levelThreshold(level + 1) <= total) level++
  const base = levelThreshold(level)
  const needed = levelThreshold(level + 1) - base
  const inLevel = total - base
  return {
    level,
    inLevel,
    needed,
    remaining: needed - inLevel,
    progress: needed <= 0 ? 0 : Math.min(1, Math.max(0, inLevel / needed)),
  }
}

export interface DayPoints {
  date: Date
  points: number
}

export interface XpEvent {
  kind: XpKind
  points: number
  at: Date
}

export interface PersonalGrowth {
  totalXp: number
  bySource: Record<XpKind, number>
  last14: DayPoints[]
  readingDays: Set<string>
  maxDayPoints: number
  notes: number
  quotes: number
  otherPosts: number
  recent: XpEvent[]
  today: string
  bonus: number
}

const MILESTONES = [3, 7, 14, 21, 30, 60, 100, 180, 365]

function dayKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function currentStreak(days: Set<string>, today: string): number {
  const t = new Date(today)
  let cursor = days.has(today) ? t : new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1)
  let n = 0
  while (days.has(dayKey(cursor))) {
    n++
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1)
  }
  return n
}

export function longestStreak(days: Set<string>): number {
  if (days.size === 0) return 0
  const sorted = [...days].sort()
  let best = 1
  let run = 1
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1] + 'T00:00:00Z')
    const curr = new Date(sorted[i] + 'T00:00:00Z')
    const gap = Math.round((curr.getTime() - prev.getTime()) / 86400000)
    run = gap === 1 ? run + 1 : 1
    if (run > best) best = run
  }
  return best
}

export const SAMPLE_GROWTH: PersonalGrowth = (() => {
  const now = new Date()
  const today = dayKey(now)
  const days: DayPoints[] = []
  const reading = new Set<string>()
  const pointsByDay: Record<string, number> = {}
  // seed 14 days with some points
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const k = dayKey(d)
    const p = i === 0 ? 40 : i === 1 ? 25 : i === 3 ? 60 : i === 5 ? 15 : i === 7 ? 35 : i === 10 ? 20 : 0
    days.push({ date: d, points: p })
    if (p > 0) {
      reading.add(k)
      pointsByDay[k] = p
    }
  }
  // add a few more reading days for streak continuity
  reading.add(dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14)))
  const recent: XpEvent[] = [
    { kind: 'dailyReading', points: 40, at: new Date(now.getTime() - 2 * 3600 * 1000) },
    { kind: 'content', points: 15, at: new Date(now.getTime() - 1 * 86400 * 1000) },
    { kind: 'dailyReading', points: 25, at: new Date(now.getTime() - 2 * 86400 * 1000) },
    { kind: 'challengeDay', points: 30, at: new Date(now.getTime() - 3 * 86400 * 1000) },
    { kind: 'content', points: 10, at: new Date(now.getTime() - 4 * 86400 * 1000) },
  ]
  return {
    totalXp: 1240,
    bySource: { dailyReading: 720, challengeDay: 180, content: 260, other: 80 },
    last14: days,
    readingDays: reading,
    maxDayPoints: 60,
    notes: 12,
    quotes: 7,
    otherPosts: 3,
    recent,
    today,
    bonus: 80,
  }
})()

export function nextMilestone(streak: number): number | null {
  for (const m of MILESTONES) if (m > streak) return m
  return null
}

export function weekdayShortFa(d: Date): string {
  const names = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']
  // JS getDay: 0=Sun..6=Sat. Map to Persian weekday short labels loosely.
  return names[d.getDay()]
}

export function toJalaliDay(d: Date): number {
  // Approximate; good enough for display sample. Real app uses persian-date.
  return d.getDate()
}

export function persianDigits(n: number): string {
  return n.toLocaleString('fa-IR')
}

export function grouped(n: number): string {
  return Math.abs(n).toLocaleString('fa-IR')
}