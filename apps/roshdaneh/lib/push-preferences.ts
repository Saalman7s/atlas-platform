type Prefs = { enabled?: boolean; quietStart?: string; quietEnd?: string }

export function isInQuietHours(prefs: Prefs | null | undefined, now: Date = new Date()): boolean {
  if (!prefs?.quietStart || !prefs?.quietEnd) return false
  const [sh, sm] = prefs.quietStart.split(':').map(Number)
  const [eh, em] = prefs.quietEnd.split(':').map(Number)
  const minutes = now.getHours() * 60 + now.getMinutes()
  const start = sh * 60 + sm
  const end = eh * 60 + em
  if (start < end) return minutes >= start && minutes < end
  // wraps midnight
  return minutes >= start || minutes < end
}

export function nextQuietEnd(prefs: Prefs | null | undefined, now: Date = new Date()): Date {
  if (!prefs?.quietStart || !prefs?.quietEnd) return now
  const [eh, em] = prefs.quietEnd.split(':').map(Number)
  const end = new Date(now)
  end.setHours(eh, em, 0, 0)
  if (end <= now) end.setDate(end.getDate() + 1)
  return end
}

export function isPushEnabled(prefs: Prefs | null | undefined): boolean {
  return prefs?.enabled !== false
}
