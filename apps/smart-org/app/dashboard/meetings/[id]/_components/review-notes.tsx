'use client'

// تب «جزوه» در صفحه‌ی بازبینی — کارت ۸ب.
//
// Source (سبک کارت‌ها): `apps/smart-org/app/dashboard/meetings/**` (کارت 8الف
//   review-summary.tsx) — همان `Card`/`CardContent`/`Badge` و فاصله‌ی `gap-4`.
//
// فقط برای `CLASS_TEACH`/`CLASS_LEARN` نمایش داده می‌شود:
//   CLASS_LEARN  → خلاصه، واژگان (TERM suggestions)، سؤال‌های بی‌پاسخ (QUESTION items)
//   CLASS_TEACH  → خلاصه، سؤال‌های دانش‌آموز (QUESTION items)،
//                  پیشنهادهای جلسه‌ی بعد (DECISION items)
//
// drift های عمدی:
//  • دانلود Markdown سمت کلاینت — `Blob` + `URL.createObjectURL` بدون هیچ
//    endpoint ی اضافه؛ PDF نه (کارت مستریح صریح است).
//  • واژگان در یک جدول HTML ساده نه DataGrid — ≤ ۴۰ ردیف حداکثر (extract.ts).
//  • نکات کلیدی از `meeting.summary` استخراج نمی‌شوند (parsing شکننده) —
//    summary کامل نمایش داده می‌شود؛ نکات کلیدی extract.ts در همان متن
//    خلاصه embed شده‌اند.
import { useCallback } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  CardTitle,
  KeenIcon,
} from '@atlas/ui'
import {
  NOTES_DOWNLOAD_BTN,
  NOTES_EMPTY,
  NOTES_NOT_CLASS,
  NOTES_QUESTIONS_LABEL,
  NOTES_SUGGESTIONS_LABEL,
  NOTES_SUMMARY_LABEL,
  NOTES_VOCAB_COL_MEANING,
  NOTES_VOCAB_COL_TERM,
  NOTES_VOCAB_LABEL,
  TAB_NOTES,
  formatClock,
} from '../_review-strings'
import type { MeetingItemRow, ReviewMeetingDetail, VocabTermRow } from '../_review-types'

interface Props {
  meeting: ReviewMeetingDetail
  items: MeetingItemRow[]
  terms: VocabTermRow[]
}

/** Build a Markdown string from the class notes data and trigger a download. */
function downloadMarkdown(
  meeting: ReviewMeetingDetail,
  items: MeetingItemRow[],
  terms: VocabTermRow[],
) {
  const isLearn = meeting.kind === 'CLASS_LEARN'
  const lines: string[] = []

  lines.push(`# جزوه‌ی کلاس — ${meeting.title}`)
  lines.push('')

  if (meeting.summary) {
    lines.push(`## ${NOTES_SUMMARY_LABEL}`)
    lines.push('')
    lines.push(meeting.summary)
    lines.push('')
  }

  if (isLearn && terms.length > 0) {
    lines.push(`## ${NOTES_VOCAB_LABEL}`)
    lines.push('')
    lines.push(`| ${NOTES_VOCAB_COL_TERM} | ${NOTES_VOCAB_COL_MEANING} |`)
    lines.push('|---|---|')
    for (const t of terms) {
      lines.push(`| ${t.term} | ${t.detail ?? '—'} |`)
    }
    lines.push('')
  }

  const questions = items.filter((i) => i.kind === 'QUESTION')
  if (questions.length > 0) {
    lines.push(`## ${NOTES_QUESTIONS_LABEL}`)
    lines.push('')
    for (const q of questions) {
      lines.push(`- ${q.text}`)
    }
    lines.push('')
  }

  if (!isLearn) {
    const suggestions = items.filter((i) => i.kind === 'DECISION')
    if (suggestions.length > 0) {
      lines.push(`## ${NOTES_SUGGESTIONS_LABEL}`)
      lines.push('')
      for (const s of suggestions) {
        lines.push(`- ${s.text}`)
      }
      lines.push('')
    }
  }

  const md = lines.join('\n')
  const blob = new Blob([md], { type: 'text/markdown; charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `جزوه-${meeting.id.slice(-6)}.md`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function ReviewNotes({ meeting, items, terms }: Props) {
  const isClass = meeting.kind === 'CLASS_TEACH' || meeting.kind === 'CLASS_LEARN'
  const isLearn = meeting.kind === 'CLASS_LEARN'

  const handleDownload = useCallback(() => {
    downloadMarkdown(meeting, items, terms)
  }, [meeting, items, terms])

  if (!isClass) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-sm text-muted-foreground">{NOTES_NOT_CLASS}</p>
        </CardContent>
      </Card>
    )
  }

  const questions = items.filter((i) => i.kind === 'QUESTION')
  const suggestions = items.filter((i) => i.kind === 'DECISION')
  const hasContent = !!(meeting.summary || questions.length || terms.length || suggestions.length)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{TAB_NOTES}</span>
        <Button
          size="sm"
          variant="ghost"
          onClick={handleDownload}
          disabled={!hasContent}
        >
          <KeenIcon icon="file-down" className="me-1.5" />
          {NOTES_DOWNLOAD_BTN}
        </Button>
      </div>

      {!hasContent && (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-sm text-muted-foreground">{NOTES_EMPTY}</p>
          </CardContent>
        </Card>
      )}

      {/* Summary */}
      {meeting.summary && (
        <Card>
          <CardHeader className="py-3">
            <CardHeading>
              <CardTitle className="text-base">{NOTES_SUMMARY_LABEL}</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent className="pt-0 pb-4">
            <p className="whitespace-pre-wrap text-sm leading-7">{meeting.summary}</p>
          </CardContent>
        </Card>
      )}

      {/* Vocabulary — CLASS_LEARN only */}
      {isLearn && terms.length > 0 && (
        <Card>
          <CardHeader className="py-3">
            <CardHeading>
              <CardTitle className="text-base">{NOTES_VOCAB_LABEL}</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="p-2 font-medium">{NOTES_VOCAB_COL_TERM}</th>
                    <th className="p-2 font-medium">{NOTES_VOCAB_COL_MEANING}</th>
                    <th className="p-2 font-medium text-muted-foreground">زمان</th>
                  </tr>
                </thead>
                <tbody>
                  {terms.map((term) => (
                    <tr
                      key={term.id}
                      className="border-b border-border last:border-b-0 hover:bg-muted/30"
                    >
                      <td className="p-2">
                        <Badge variant="secondary" size="sm">
                          {term.term}
                        </Badge>
                      </td>
                      <td className="p-2 text-sm">{term.detail ?? '—'}</td>
                      <td
                        className="p-2 font-mono text-[11px] tabular-nums text-muted-foreground"
                        dir="ltr"
                      >
                        [{formatClock(term.atMs)}]
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Unanswered questions */}
      {questions.length > 0 && (
        <Card>
          <CardHeader className="py-3">
            <CardHeading>
              <CardTitle className="text-base">{NOTES_QUESTIONS_LABEL}</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent className="pt-0 pb-4">
            <ul className="space-y-2">
              {questions.map((q) => (
                <li key={q.id} className="flex items-start gap-2 text-sm">
                  <KeenIcon icon="question" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <span>{q.text}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Next-session suggestions — CLASS_TEACH only */}
      {!isLearn && suggestions.length > 0 && (
        <Card>
          <CardHeader className="py-3">
            <CardHeading>
              <CardTitle className="text-base">{NOTES_SUGGESTIONS_LABEL}</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent className="pt-0 pb-4">
            <ul className="space-y-2">
              {suggestions.map((s) => (
                <li key={s.id} className="flex items-start gap-2 text-sm">
                  <KeenIcon icon="arrow-right" className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>{s.text}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
