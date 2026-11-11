'use client'

// صفحه‌ی زنده‌ی جلسه/کلاس — سرآیند وضعیت + ستون متن + ستون دستیار.
//
// Source (چیدمان دو ستونی و کارت سرآیند): vendor/metronic/
// metronic-tailwind-react-concepts/app/crm/company/company-records.tsx و
// company-records-overview.tsx — `grid` با ستون اصلی و ستون کناری، که در
// موبایل روی هم می‌نشینند. موبایل‌اول: ستون متن اول می‌آید (§۲ «موبایل‌اول»).
//
// drift های عمدی:
//  • عددهای KPI ی مرجع (Progress، AvatarGroup ی مهمان‌ها) جایشان را به
//    وضعیت واقعی ی حلقه‌ی زنده دادند: تأخیر (`lagMs`)، صف تکه‌ها، وضعیت
//    Wake Lock. هیچ عدد نمایشی ساخته نشد (قاعده‌ی «فقط عدد واقعی» ی این اپ).
//  • دکمه‌های ثابت سرآیند مرجع (Share/Export/Settings) TODO شده‌اند.
import { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  CircleStop,
  Info,
  Lock,
  MonitorSpeaker,
  Mic,
  Radio,
  Timer,
  TriangleAlert,
  Upload,
} from 'lucide-react'
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  AlertToolbar,
  Badge,
  Button,
  Card,
  CardContent,
  Separator,
} from '@atlas/ui'
import {
  AUDIO_SOURCE_LABELS,
  MEETING_KIND_LABELS,
  MEETING_STATUS_LABELS,
  WAKE_LOCK_UNSUPPORTED_NOTE,
  formatClock,
  formatJalaliDateTime,
  formatLag,
  lagTone,
  readApiMessage,
  toPersianDigits,
} from '../../_strings'
import type { MeetingDetail, SegmentRow, SuggestionRow } from '../../_types'
import { AssistCards } from './assist-cards'
import { TranscriptColumn } from './transcript-column'
import { useLiveRecorder } from './use-live-recorder'

interface Props {
  meeting: MeetingDetail
  initialSegments: SegmentRow[]
  initialSuggestions: SuggestionRow[]
}

function SourceIcon({ source }: { source: MeetingDetail['audioSource'] }) {
  if (source === 'TAB') return <MonitorSpeaker className="size-3.5" />
  if (source === 'UPLOAD') return <Upload className="size-3.5" />
  return <Mic className="size-3.5" />
}

export function MeetingLive({ meeting, initialSegments, initialSuggestions }: Props) {
  const router = useRouter()
  const live = useLiveRecorder({ meeting, initialSegments, initialSuggestions })

  // `finish` endpoint may respond with an informational message (e.g.
  // `jobs_unavailable` ⇒ «سرویس رونویسی هنوز نسخهٔ پاس دوم را ندارد.»)
  // that is not an error — the recording is safely stored, the second-pass
  // job just was not queued yet. We show it as a dismissible info banner,
  // never as a destructive error. Non-2xx ⇒ separate error banner.
  const [finishNote, setFinishNote] = useState<string | null>(null)
  const [finishError, setFinishError] = useState<string | null>(null)

  const isLiveMeeting = meeting.status === 'LIVE'
  const recording = live.phase === 'recording'
  const busy = live.phase === 'starting' || live.phase === 'stopping'

  const handleStop = useCallback(async () => {
    await live.stop()
    // `live.stop()` already drains the PCM queue and waits for the
    // archive's own tail part (`use-live-recorder.ts`'s `stopArchive`)
    // before returning, so every part this browser is ever going to send
    // has either landed or been queued for retry by the time `finish` is
    // called — starting the second pass against a still-growing archive
    // would read a job that never sees the last part.
    try {
      const res = await fetch(`/api/meetings/${meeting.id}/finish`, { method: 'POST' })
      if (res.ok) {
        try {
          const body = (await res.json()) as { message?: string }
          if (body?.message) setFinishNote(body.message)
        } catch {
          // no JSON body — normal 204/200 with no content
        }
      } else {
        // 4xx/5xx: show a Persian error banner; the recording itself is safe
        // (already stored), so this is non-fatal — the user or a retry can
        // call `finish` again via the review page.
        setFinishError(await readApiMessage(res, 'پردازش نهایی جلسه ممکن نشد.'))
      }
    } catch {
      // Network-level failure — same "never block on this" rule the archive
      // upload itself follows. The meeting stays UPLOADED; a later refresh
      // can re-POST finish idempotently.
    }
    // وضعیت ردیف سمت سرور به `UPLOADED` (یا `TRANSCRIBING`) رفته ⇒ صفحه
    // (server component) دوباره خوانده می‌شود تا سرآیند همان را نشان دهد.
    router.refresh()
  }, [live, meeting.id, router])

  const lag = live.lagMs
  const tone = lag === null ? 'default' : lagTone(lag)

  return (
    <div className="space-y-5">
      {/* سرآیند وضعیت */}
      <Card>
        <CardContent className="flex flex-col gap-4 py-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant={meeting.kind === 'MEETING' ? 'secondary' : 'info'} appearance="light">
              {MEETING_KIND_LABELS[meeting.kind]}
            </Badge>
            <Badge variant={isLiveMeeting ? 'destructive' : 'secondary'} appearance="light" className="gap-1.5">
              {isLiveMeeting && <Radio className="size-3 animate-pulse" />}
              {MEETING_STATUS_LABELS[meeting.status]}
            </Badge>
            <Badge variant="outline" className="gap-1.5">
              <SourceIcon source={meeting.audioSource} />
              {AUDIO_SOURCE_LABELS[meeting.audioSource]}
            </Badge>
            {meeting.confidential && (
              <Badge variant="outline" className="gap-1.5">
                <Lock className="size-3" /> محرمانه
              </Badge>
            )}
            <span className="text-xs text-muted-foreground">{formatJalaliDateTime(meeting.startsAt)}</span>
          </div>

          {meeting.agenda && (
            <>
              <Separator />
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-foreground">
                  {meeting.kind === 'MEETING' ? 'دستور جلسه' : 'سرفصل کلاس'}
                </span>
                <p className="whitespace-pre-line text-xs leading-6 text-muted-foreground">{meeting.agenda}</p>
              </div>
            </>
          )}

          <Separator />

          <div className="flex flex-wrap items-center gap-3">
            {isLiveMeeting && !recording && (
              <Button onClick={() => void live.start()} disabled={busy}>
                <Radio className="size-4" />
                {live.phase === 'starting' ? 'در حال شروع…' : 'شروع ضبط'}
              </Button>
            )}
            {recording && (
              <Button variant="destructive" onClick={() => void handleStop()} disabled={live.phase === 'stopping'}>
                <CircleStop className="size-4" />
                {live.phase === 'stopping' ? 'در حال پایان…' : 'پایان ضبط'}
              </Button>
            )}

            {recording && (
              <span className="flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground" dir="ltr">
                <Timer className="size-3.5" />
                {formatClock(live.elapsedSeconds * 1000)}
              </span>
            )}

            {/* تأخیر سرور — §۲ «تأخیر وضعیت (lagMs) نمایش داده می‌شود» */}
            {lag !== null && (
              <Badge
                variant={tone === 'danger' ? 'destructive' : tone === 'warning' ? 'warning' : 'secondary'}
                appearance="light"
              >
                {formatLag(lag)}
              </Badge>
            )}

            {live.pendingChunks > 0 && (
              <span className="text-xs text-muted-foreground">
                {`${toPersianDigits(String(live.pendingChunks))} تکه در صف ارسال`}
              </span>
            )}

            {!isLiveMeeting && (
              <span className="text-xs text-muted-foreground">
                این جلسه زنده نیست؛ متن و پیشنهادهای ثبت‌شده فقط برای خواندن است.
                {/* TODO (کارت ۸): تب‌های بازبینی — خلاصه، مصوبه‌ها و تسک‌ها،
                    متن با پخش صوت، و جزوه‌ی کلاس. */}
              </span>
            )}
          </div>

          {/* Wake Lock — §۶ «ضبط موبایل با خاموشی صفحه قطع شود» */}
          {recording && !live.wakeLockSupported && (
            <Alert variant="warning" appearance="light" size="sm">
              <AlertIcon>
                <TriangleAlert className="size-4" />
              </AlertIcon>
              <AlertContent>
                <AlertDescription>{WAKE_LOCK_UNSUPPORTED_NOTE}</AlertDescription>
              </AlertContent>
            </Alert>
          )}
          {recording && live.wakeLockSupported && !live.wakeLockActive && (
            <Alert variant="warning" appearance="light" size="sm">
              <AlertIcon>
                <TriangleAlert className="size-4" />
              </AlertIcon>
              <AlertContent>
                <AlertDescription>
                  صفحه روشن نگه داشته نشد (مرورگر اجازه نداد یا صفحه در پس‌زمینه است). این تب را باز و
                  روی صفحه نگه دارید.
                </AlertDescription>
              </AlertContent>
            </Alert>
          )}

          {/* خطاها با پیام فارسی ی خود API (۴۰۹ مشغول، ۵۰۳ حافظه، رضایت) */}
          {live.error && (
            <Alert variant="destructive" appearance="light" size="sm">
              <AlertIcon>
                <AlertTriangle className="size-4" />
              </AlertIcon>
              <AlertContent>
                <AlertTitle>مشکلی پیش آمد</AlertTitle>
                <AlertDescription>{live.error}</AlertDescription>
              </AlertContent>
              <AlertToolbar>
                <Button size="sm" variant="ghost" onClick={live.clearError}>
                  بستن
                </Button>
              </AlertToolbar>
            </Alert>
          )}

          {/* پیام اطلاعاتی `finish` — مثلاً `jobs_unavailable`: ضبط ذخیره
              شده ولی صف پردازش هنوز آماده نیست. خطا نیست؛ کاربر را
              نگران نمی‌کند (card 6d). */}
          {finishNote && (
            <Alert variant="info" appearance="light" size="sm">
              <AlertIcon>
                <Info className="size-4" />
              </AlertIcon>
              <AlertContent>
                <AlertDescription>{finishNote}</AlertDescription>
              </AlertContent>
              <AlertToolbar>
                <Button size="sm" variant="ghost" onClick={() => setFinishNote(null)}>
                  بستن
                </Button>
              </AlertToolbar>
            </Alert>
          )}

          {/* خطای `finish` — ضبط ذخیره شده ولی شروع پردازش ممکن نشد؛
              صفحه‌ی بازبینی می‌تواند دوباره امتحان کند (card 6d). */}
          {finishError && (
            <Alert variant="destructive" appearance="light" size="sm">
              <AlertIcon>
                <AlertTriangle className="size-4" />
              </AlertIcon>
              <AlertContent>
                <AlertTitle>شروع پردازش ممکن نشد</AlertTitle>
                <AlertDescription>{finishError}</AlertDescription>
              </AlertContent>
              <AlertToolbar>
                <Button size="sm" variant="ghost" onClick={() => setFinishError(null)}>
                  بستن
                </Button>
              </AlertToolbar>
            </Alert>
          )}

          {/* TODO (مترونیک company-records.tsx): دکمه‌های ثابت سرآیند
              (Share، Export، Settings) و `AvatarGroup` ی مهمان‌ها. حاضران
              در کارت ۸ کنار تب‌های بازبینی می‌آیند. */}
        </CardContent>
      </Card>

      {/* دو ستون: متن (اصلی) + دستیار (کناری). موبایل: متن اول. */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TranscriptColumn
            segments={live.segments}
            prerenderedIds={live.prerenderedSegmentIds}
            listening={recording}
          />
        </div>
        <div className="lg:col-span-1">
          <AssistCards
            kind={meeting.kind}
            suggestions={live.suggestions}
            readOnly={!isLiveMeeting}
            onSuggestionState={live.setSuggestionState}
            onAddNote={live.addMyNote}
          />
        </div>
      </div>
    </div>
  )
}
