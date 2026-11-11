// صفحه‌ی یک جلسه/کلاس — زنده (ضبط + متن + دستیار)، در حال پردازش، یا بازبینی.
//
// وضعیت‌بندی (§۲ و spec کارت ۸الف):
//  • LIVE          → نمای زنده‌ی فعلی (MeetingLive) — بی تغییر.
//  • UPLOADED      → نمای زنده (همان MeetingLive؛ ضبط متوقف شده ولی
//                    UI هنوز می‌تواند سطرها را نشان دهد).
//  • TRANSCRIBING / EXTRACTING / FAILED → کارت وضعیت با refresh دوره‌ای.
//  • REVIEW / APPROVED → نمای بازبینی با تب‌ها.
//
// دسترسی §۵ با همان `getMeetingAccess` ی `app/api/meetings/[id]/route.ts`
// سنجیده می‌شود، نه با یک کوئری دست‌ساز تازه: «نه قابل دیدن» ⇒
// `notFound()`، همان ۴۰۴ ی route ها (۴۰۳ خودش لو می‌دهد جلسه وجود دارد).
//
// اولین نقاشی سمت سرور است (تکه‌ها و پیشنهادهای ثبت‌شده)، و حلقه‌ی زنده
// از همان‌جا ادامه می‌دهد؛ پس بازخوانی صفحه وسط جلسه متن را از دست نمی‌دهد
// و `?afterSeq=` هم دوباره همه‌ی تکه‌ها را نمی‌کشد.
import { notFound } from 'next/navigation'
import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'
import { getMeetingAccess } from '@/lib/meetings/access'
import { MeetingLive } from './_components/meeting-live'
import { ReviewProcessing } from './_components/review-processing'
import { ReviewTabs } from './_components/review-tabs'
import { toMeetingDetail, toSegmentRow, toSuggestionRow } from '../_serialize'
import { toMeetingItemRow, toReviewMeetingDetail, toVocabTermRow } from './_review-serialize'
import { MEETING_KIND_LABELS } from '../_strings'
import { REVIEW_PAGE_DESCRIPTION } from './_review-strings'
import { MeetingSuggestionKind } from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function MeetingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireAuth()

  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') notFound()
  const meeting = access.meeting

  const status = meeting.status

  // ── LIVE / UPLOADED — full live view ────────────────────────────────────
  if (status === 'LIVE' || status === 'UPLOADED') {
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

  // ── TRANSCRIBING / EXTRACTING — processing card (polls until done) ──────
  if (status === 'TRANSCRIBING' || status === 'EXTRACTING') {
    return (
      <PageShell title={meeting.title} description={REVIEW_PAGE_DESCRIPTION}>
        <ReviewProcessing status={status} />
      </PageShell>
    )
  }

  // ── REVIEW / APPROVED / FAILED — review tabs ───────────────────────────
  // FAILED: extraction failed but transcript may still exist; show review
  // tabs with a failure banner so the user can at least read the transcript.
  //
  // Load resolved attendees (Membership → User.fullName) + items + terms.
  const [meetingWithAttendees, items, termSuggestions] = await Promise.all([
    db.meeting.findFirst({
      where: { id: meeting.id },
      include: {
        attendees: {
          include: {
            membership: {
              select: {
                id: true,
                jobTitle: true,
                user: { select: { fullName: true } },
              },
            },
          },
        },
      },
    }),
    db.meetingItem.findMany({
      where: { meetingId: meeting.id },
      orderBy: [{ quoteTs: 'asc' }, { createdAt: 'asc' }],
    }),
    // TERM suggestions — only used by CLASS_LEARN notes tab; harmless to
    // load for all kinds (always a small or empty set for non-class meetings).
    db.meetingSuggestion.findMany({
      where: { meetingId: meeting.id, kind: MeetingSuggestionKind.TERM },
      orderBy: { atMs: 'asc' },
    }),
  ])

  // Should never happen — `getMeetingAccess` just returned it — but guard
  // against a race between the two queries.
  if (!meetingWithAttendees) notFound()

  const reviewDetail = toReviewMeetingDetail(meetingWithAttendees)
  const itemRows = items.map(toMeetingItemRow)
  const termRows = termSuggestions.map(toVocabTermRow)

  return (
    <PageShell title={meeting.title} description={REVIEW_PAGE_DESCRIPTION}>
      <ReviewTabs
        meeting={reviewDetail}
        initialItems={itemRows}
        attendees={reviewDetail.attendees}
        initialTerms={termRows}
        failed={status === 'FAILED'}
      />
    </PageShell>
  )
}
