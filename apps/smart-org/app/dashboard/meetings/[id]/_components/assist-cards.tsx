'use client'

// Source: vendor/metronic/metronic-tailwind-react-concepts/app/crm/company/
// company-records-overview-{notes,tasks,highlights}.tsx — کارت کناری:
// `Collapsible` + دکمه‌ی ghost ی عنوان با `ChevronRight` ی چرخان +
// `Card className="shadow-none"` + `CardContent className="space-y-3 p-3.5"`
// + فهرست `ul/li` ی `flex items-center gap-1.5 text-sm`.
//
// drift های عمدی:
//  • `Avatar` ی کاربر در هر ردیف حذف شد: پیشنهاد زنده را LLM می‌سازد، کاربر
//    ندارد. جایش زمان `[mm:ss]` ی همان لحظه از صوت نشسته.
//  • `ml-auto` ی زمان ⇒ `ms-auto` (قاعده‌ی ۸ ی RTL).
//  • `Tooltip` ی «Add note» ی مرجع روی کارت «یادداشت من» به یک
//    `<DictationButton>` + `Textarea` تبدیل شد (§۲ «درس ۵: نوشتن وسط جلسه
//    عملی نیست ⇒ یک لمس»).
//  • کارت «واژگان» فقط در حالت کلاس رندر می‌شود (§۲.۳).
import { useCallback, useState } from 'react'
import { BookA, Check, HelpCircle, Lightbulb, NotebookPen, X } from 'lucide-react'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Card,
  CardContent,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Textarea,
} from '@atlas/ui'
import { DictationButton } from '@atlas/voice/client'
import {
  EMPTY_LIST_HINTS,
  SUGGESTION_CARD_TITLES,
  askCardHint,
  formatClock,
} from '../../_strings'
import type { MeetingKindValue, SuggestionRow } from '../../_types'

interface SectionProps {
  title: string
  icon: React.ReactNode
  count?: number
  hint?: string
  children: React.ReactNode
  defaultOpen?: boolean
}

/** پوسته‌ی مشترک هر چهار کارت — عیناً سرآیند `Collapsible` ی مرجع. */
function AssistSection({ title, icon, count, hint, children, defaultOpen = true }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Collapsible className="space-y-2" open={open} onOpenChange={setOpen}>
      <div className="flex items-center justify-between gap-2.5">
        <CollapsibleTrigger asChild>
          <Button
            size="sm"
            variant="ghost"
            className="ps-1.5 text-sm font-semibold [&:not(:hover)[data-state=open]]:bg-transparent"
          >
            {icon}
            {title}
            {typeof count === 'number' && count > 0 && (
              <Badge size="sm" appearance="outline">
                {count}
              </Badge>
            )}
          </Button>
        </CollapsibleTrigger>
      </div>
      {hint && <p className="px-2 text-[11px] text-muted-foreground">{hint}</p>}
      <CollapsibleContent>
        <Card className="shadow-none">
          <CardContent className="space-y-3 p-3.5">{children}</CardContent>
        </Card>
      </CollapsibleContent>
    </Collapsible>
  )
}

function EmptyHint({ text }: { text: string }) {
  return <p className="text-xs text-muted-foreground">{text}</p>
}

function AtBadge({ atMs }: { atMs: number }) {
  if (atMs <= 0) return null
  return (
    <span className="ms-auto shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground" dir="ltr">
      [{formatClock(atMs)}]
    </span>
  )
}

interface Props {
  kind: MeetingKindValue
  suggestions: SuggestionRow[]
  /** غیرفعال وقتی جلسه زنده نیست — کارت ۸ حالت بازبینی را می‌سازد. */
  readOnly: boolean
  onSuggestionState: (id: string, state: 'USED' | 'DISMISSED') => Promise<void>
  onAddNote: (text: string) => Promise<boolean>
}

export function AssistCards({ kind, suggestions, readOnly, onSuggestionState, onAddNote }: Props) {
  const [note, setNote] = useState('')
  const [savingNote, setSavingNote] = useState(false)

  const questions = suggestions.filter((s) => s.kind === 'QUESTION' && s.state === 'SHOWN')
  const usedQuestions = suggestions.filter((s) => s.kind === 'QUESTION' && s.state === 'USED')
  const notes = suggestions.filter((s) => s.kind === 'NOTE' && s.state !== 'DISMISSED')
  const terms = suggestions.filter((s) => s.kind === 'TERM' && s.state !== 'DISMISSED')
  const myNotes = suggestions.filter((s) => s.kind === 'MY_NOTE' && s.state !== 'DISMISSED')

  const isClass = kind === 'CLASS_TEACH' || kind === 'CLASS_LEARN'

  const submitNote = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed) return
      setSavingNote(true)
      const ok = await onAddNote(trimmed)
      setSavingNote(false)
      if (ok) setNote('')
    },
    [onAddNote],
  )

  return (
    <div className="space-y-5">
      {/* «بپرس» — §۲.۳ متن راهنما به حالت بسته است */}
      <AssistSection
        title={SUGGESTION_CARD_TITLES.QUESTION}
        icon={<HelpCircle className="size-4 text-primary" />}
        count={questions.length}
        hint={askCardHint(kind)}
      >
        {questions.length === 0 ? (
          <EmptyHint text={EMPTY_LIST_HINTS.QUESTION} />
        ) : (
          <ul className="flex flex-col gap-3">
            {questions.map((item) => (
              <li key={item.id} className="flex flex-col gap-2 border-b border-border pb-3 last:border-0 last:pb-0">
                <div className="flex items-start gap-1.5 text-sm">
                  <span className="leading-6 text-foreground">{item.text}</span>
                  <AtBadge atMs={item.atMs} />
                </div>
                {!readOnly && (
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => void onSuggestionState(item.id, 'USED')}>
                      <Check className="size-3.5" /> پرسیدم
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => void onSuggestionState(item.id, 'DISMISSED')}>
                      <X className="size-3.5" /> رد
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {usedQuestions.length > 0 && (
          <p className="text-[11px] text-muted-foreground">
            {`${usedQuestions.length} سؤال را پرسیده‌اید.`}
          </p>
        )}
      </AssistSection>

      {/* «نکته‌ها» */}
      <AssistSection
        title={SUGGESTION_CARD_TITLES.NOTE}
        icon={<Lightbulb className="size-4 text-primary" />}
        count={notes.length}
      >
        {notes.length === 0 ? (
          <EmptyHint text={EMPTY_LIST_HINTS.NOTE} />
        ) : (
          <ul className="flex flex-col gap-2.5">
            {notes.map((item) => (
              <li key={item.id} className="flex items-start gap-1.5 text-sm">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                <span className="leading-6 text-foreground">{item.text}</span>
                <AtBadge atMs={item.atMs} />
                {!readOnly && (
                  // رد کردن نکته‌ی بی‌ربط — همان PATCH ی سؤال‌ها؛ کارت
                  // فقط برای سؤال‌ها دکمه خواسته بود، ولی نکته‌ی غلط هم
                  // باید از ستون برود وگرنه ستون پر از نویز می‌شود.
                  <Button
                    size="sm"
                    variant="ghost"
                    mode="icon"
                    title="رد"
                    onClick={() => void onSuggestionState(item.id, 'DISMISSED')}
                  >
                    <X className="size-3.5" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </AssistSection>

      {/* «واژگان» — فقط کلاس (§۲.۳) */}
      {isClass && (
        <AssistSection
          title={SUGGESTION_CARD_TITLES.TERM}
          icon={<BookA className="size-4 text-primary" />}
          count={terms.length}
        >
          {terms.length === 0 ? (
            <EmptyHint text={EMPTY_LIST_HINTS.TERM} />
          ) : (
            <ul className="flex flex-col gap-2.5">
              {terms.map((item) => (
                <li key={item.id} className="flex flex-col gap-0.5 text-sm">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-foreground">{item.text}</span>
                    <AtBadge atMs={item.atMs} />
                  </div>
                  {item.detail && <span className="text-xs leading-6 text-muted-foreground">{item.detail}</span>}
                </li>
              ))}
            </ul>
          )}
        </AssistSection>
      )}

      {/* «یادداشت من» — دیکته + متن */}
      <AssistSection
        title={SUGGESTION_CARD_TITLES.MY_NOTE}
        icon={<NotebookPen className="size-4 text-primary" />}
        count={myNotes.length}
      >
        {!readOnly && (
          <div className="flex flex-col gap-2">
            <div className="flex items-start gap-2">
              <Textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="یادداشت کوتاه؛ یا دکمه‌ی میکروفون را بزنید و بگویید."
                className="grow"
              />
              <DictationButton
                // دیکته‌ی یک‌لمسی: متن مستقیم ثبت می‌شود، نه این‌که کاربر
                // وسط جلسه دکمه‌ی دوم هم بزند (درس ۵ ی PLAN).
                onText={(text) => void submitNote(text)}
                onError={(message) => toast.error(message)}
                transcribeUrl="/api/voice/transcribe"
              />
            </div>
            <Button
              size="sm"
              variant="outline"
              className="self-end"
              disabled={savingNote || !note.trim()}
              onClick={() => void submitNote(note)}
            >
              {savingNote ? 'در حال ثبت…' : 'ثبت یادداشت'}
            </Button>
          </div>
        )}
        {myNotes.length === 0 ? (
          <EmptyHint text={EMPTY_LIST_HINTS.MY_NOTE} />
        ) : (
          <ul className="flex flex-col gap-2.5">
            {myNotes.map((item) => (
              <li key={item.id} className="flex items-start gap-1.5 text-sm">
                <NotebookPen className="mt-1 size-3.5 shrink-0 text-muted-foreground" />
                <span className="leading-6 text-foreground">{item.text}</span>
                <AtBadge atMs={item.atMs} />
              </li>
            ))}
          </ul>
        )}
      </AssistSection>
    </div>
  )
}
