'use client'

// میزبان تب‌های صفحه‌ی بازبینی — کارت ۸الف.
//
// Source (شکل Tabs): `apps/smart-org/app/dashboard/projects/[id]/tasks/
//   _components/task-views.tsx` — همان `Tabs`/`TabsList`/`TabsTrigger`/
//   `TabsContent` با state محلی چون تب‌ها داده‌ی مشترک دارند نه صفحه‌ی
//   جدا.
//
// drift های عمدی:
//  • تب‌های «متن» و «جزوه» (کارت ۸ب) جای‌خالی با نام فارسی تا 8b پرشان
//    کند — props روشن تعریف شده تا 8b بدون تغییر API اضافه کند.
//  • در حالت کلاس (`isClass=true`) تب «مصوبه‌ها و تسک‌ها» پنهان نمی‌شود
//    — جدول داخلی TASK rows را پنهان می‌کند ولی DECISION/QUESTION باقی
//    می‌مانند.
import { useState } from 'react'
import { KeenIcon, Tabs, TabsContent, TabsList, TabsTrigger } from '@atlas/ui'
import {
  TAB_ITEMS,
  TAB_NOTES,
  TAB_SUMMARY,
  TAB_TRANSCRIPT,
} from '../_review-strings'
import type { AttendeeRow, MeetingItemRow, ReviewMeetingDetail } from '../_review-types'
import { ReviewItems } from './review-items'
import { ReviewSummary } from './review-summary'

interface Props {
  meeting: ReviewMeetingDetail
  initialItems: MeetingItemRow[]
  attendees: AttendeeRow[]
  /**
   * Filled by card 8b when it adds transcript/notes tabs. Keep these props
   * explicit so the caller (page.tsx) doesn't need to change when 8b arrives.
   */
  transcriptSlot?: React.ReactNode
  notesSlot?: React.ReactNode
}

export function ReviewTabs({ meeting, initialItems, attendees, transcriptSlot, notesSlot }: Props) {
  const [tab, setTab] = useState('summary')

  const isClass = meeting.kind === 'CLASS_TEACH' || meeting.kind === 'CLASS_LEARN'
  const readOnly = meeting.status === 'APPROVED' || meeting.status === 'PUSHED'

  return (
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

        {/* Placeholder tabs — card 8b fills these in */}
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
          />
        </TabsContent>
      )}

      {/* Card 8b fills in the real content via slot; until then renders a
          polite coming-soon message so the tab isn't broken. */}
      <TabsContent value="transcript" className="m-0">
        {transcriptSlot ?? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            متن جلسه در حال آماده‌سازی است.
          </div>
        )}
      </TabsContent>

      {isClass && (
        <TabsContent value="notes" className="m-0">
          {notesSlot ?? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              جزوه‌ی کلاس در حال آماده‌سازی است.
            </div>
          )}
        </TabsContent>
      )}
    </Tabs>
  )
}
