'use client'

// میزبان تب‌های صفحه‌ی بازبینی — کارت ۸الف + ۸ب.
//
// Source (شکل Tabs): `apps/smart-org/app/dashboard/projects/[id]/tasks/
//   _components/task-views.tsx` — همان `Tabs`/`TabsList`/`TabsTrigger`/
//   `TabsContent` با state محلی چون تب‌ها داده‌ی مشترک دارند نه صفحه‌ی
//   جدا.
//
// کارت ۸ب: تب‌های «متن» و «جزوه» واقعی اضافه شد. `transcriptSlot` /
//   `notesSlot` حذف شد — ReviewTranscript و ReviewNotes مستقیم import
//   می‌شوند. `onSeekRequest` از ReviewItems به ReviewTranscript وصل شد:
//   کلیک روی زمان نقل‌قول در تب مصوبه‌ها ⇒ تب متن باز می‌شود + seek.
//
// drift های عمدی:
//  • در حالت کلاس (`isClass=true`) تب «مصوبه‌ها و تسک‌ها» پنهان نمی‌شود
//    — جدول داخلی TASK rows را پنهان می‌کند ولی DECISION/QUESTION باقی
//    می‌مانند.
//  • `failedBanner` prop برای حالت FAILED: جلسه با خطا پردازش شده ولی
//    متن زنده‌اش ممکن است موجود باشد — همان تب‌ها با بنر خطا.
import { useCallback, useState } from 'react'
import { Alert, AlertContent, AlertDescription, AlertIcon, KeenIcon, Tabs, TabsContent, TabsList, TabsTrigger } from '@atlas/ui'
import {
  REVIEW_FAILED_HINT,
  REVIEW_FAILED_TITLE,
  TAB_ITEMS,
  TAB_NOTES,
  TAB_SUMMARY,
  TAB_TRANSCRIPT,
} from '../_review-strings'
import type { AttendeeRow, MeetingItemRow, ReviewMeetingDetail, VocabTermRow } from '../_review-types'
import { ReviewItems } from './review-items'
import { ReviewNotes } from './review-notes'
import { ReviewSummary } from './review-summary'
import { ReviewTranscript } from './review-transcript'

interface Props {
  meeting: ReviewMeetingDetail
  initialItems: MeetingItemRow[]
  attendees: AttendeeRow[]
  /** Vocabulary terms (MeetingSuggestion kind TERM) — only relevant for
   * CLASS_LEARN; empty array for other kinds. */
  initialTerms: VocabTermRow[]
  /** When true, renders a failure banner above the tabs (FAILED status). */
  failed?: boolean
}

export function ReviewTabs({ meeting, initialItems, attendees, initialTerms, failed }: Props) {
  const [tab, setTab] = useState('summary')
  const [seekMs, setSeekMs] = useState<number | null>(null)

  const isClass = meeting.kind === 'CLASS_TEACH' || meeting.kind === 'CLASS_LEARN'
  const readOnly = meeting.status === 'APPROVED' || meeting.status === 'PUSHED'

  /** Called from ReviewItems when user clicks a quote timestamp. */
  const handleSeekRequest = useCallback((ms: number) => {
    setSeekMs(ms)
    setTab('transcript')
  }, [])

  const handleSeekConsumed = useCallback(() => {
    setSeekMs(null)
  }, [])

  return (
    <div className="space-y-4">
      {failed && (
        <Alert variant="destructive" appearance="light">
          <AlertIcon>
            <KeenIcon icon="warning-triangle" className="size-4" />
          </AlertIcon>
          <AlertContent>
            <p className="font-medium">{REVIEW_FAILED_TITLE}</p>
            <AlertDescription>{REVIEW_FAILED_HINT}</AlertDescription>
          </AlertContent>
        </Alert>
      )}

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="summary">
            <KeenIcon icon="document" className="me-1.5" />
            {TAB_SUMMARY}
          </TabsTrigger>

          {/* TASK tab is hidden when meeting is a class — card 8a spec */}
          {!isClass && (
            <TabsTrigger value="items">
              <KeenIcon icon="check-circle" className="me-1.5" />
              {TAB_ITEMS}
            </TabsTrigger>
          )}

          <TabsTrigger value="transcript">
            <KeenIcon icon="text-align-left" className="me-1.5" />
            {TAB_TRANSCRIPT}
          </TabsTrigger>

          {isClass && (
            <TabsTrigger value="notes">
              <KeenIcon icon="book" className="me-1.5" />
              {TAB_NOTES}
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="summary" className="m-0">
          <ReviewSummary meeting={meeting} />
        </TabsContent>

        {!isClass && (
          <TabsContent value="items" className="m-0">
            <ReviewItems
              meetingId={meeting.id}
              initialItems={initialItems}
              attendees={attendees}
              isClass={isClass}
              readOnly={readOnly}
              onSeekRequest={handleSeekRequest}
            />
          </TabsContent>
        )}

        <TabsContent value="transcript" className="m-0">
          <ReviewTranscript
            meetingId={meeting.id}
            audioDeletedAt={meeting.audioDeletedAt}
            partCount={meeting.partCount}
            seekMs={seekMs}
            onSeekConsumed={handleSeekConsumed}
          />
        </TabsContent>

        {isClass && (
          <TabsContent value="notes" className="m-0">
            <ReviewNotes
              meeting={meeting}
              items={initialItems}
              terms={initialTerms}
            />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
