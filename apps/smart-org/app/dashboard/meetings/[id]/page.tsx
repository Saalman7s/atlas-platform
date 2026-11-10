// صفحه‌ی یک جلسه/کلاس — زنده (ضبط + متن + دستیار) یا فقط‌خواندنی.
//
// دسترسی §۵ با همان `getMeetingAccess` ی `app/api/meetings/**` سنجیده
// می‌شود، نه با یک کوئری دست‌ساز تازه: «نه قابل دیدن» ⇒ `notFound()`، همان
// ۴۰۴ ی route ها (۴۰۳ خودش لو می‌دهد جلسه وجود دارد).
//
// اولین نقاشی سمت سرور است (تکه‌ها و پیشنهادهای ثبت‌شده)، و حلقه‌ی زنده از
// همان‌جا ادامه می‌دهد؛ پس بازخوانی صفحه وسط جلسه متن را از دست نمی‌دهد و
// `?afterSeq=` هم دوباره همه‌ی تکه‌ها را نمی‌کشد.
import { notFound } from 'next/navigation'
import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'
import { getMeetingAccess } from '@/lib/meetings/access'
import { MeetingLive } from './_components/meeting-live'
import { toMeetingDetail, toSegmentRow, toSuggestionRow } from '../_serialize'
import { MEETING_KIND_LABELS } from '../_strings'

export const dynamic = 'force-dynamic'

export default async function MeetingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireAuth()

  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') notFound()
  const meeting = access.meeting

  const [segments, suggestions] = await Promise.all([
    db.meetingLiveSegment.findMany({
      where: { meetingId: meeting.id },
      orderBy: [{ seq: 'asc' }, { startMs: 'asc' }],
    }),
    db.meetingSuggestion.findMany({
      where: { meetingId: meeting.id },
      orderBy: { createdAt: 'asc' },
    }),
  ])

  const detail = toMeetingDetail(meeting)

  return (
    <PageShell title={meeting.title} description={MEETING_KIND_LABELS[detail.kind]}>
      <MeetingLive
        meeting={detail}
        initialSegments={segments.map(toSegmentRow)}
        initialSuggestions={suggestions.map(toSuggestionRow)}
      />
    </PageShell>
  )
}
