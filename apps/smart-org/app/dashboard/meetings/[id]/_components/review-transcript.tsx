'use client'

// تب «متن» در صفحه‌ی بازبینی — کارت ۸ب.
//
// Source (خط زمانی): `vendor/metronic/metronic-tailwind-react-concepts/app/crm/
//   company/company-records-activity.tsx` — هر ردیف `relative flex gap-3` با
//   یک نشان گرد `size-6 shrink-0 rounded-md border` و خط عمودی
//   `absolute top-6 start-2.5 h-full w-px bg-border` بین ردیف‌ها.
//
// Source (سبک): `[id]/_components/transcript-column.tsx` — همان کارت RTL،
//   رنگ‌بندی، نشان زمان `[mm:ss]` با `font-mono tabular-nums`.
//
// drift های عمدی:
//  • Avatar ی گوینده ⇒ نشان زمان [mm:ss] (تشخیص گوینده §۷ «آنچه ساخته
//    نمی‌شود» است). زمان کلیک‌پذیر است و قطعه‌ی صوتی `floor(ms/60000)` را
//    بار می‌کند.
//  • گروه‌بندی ماهانه‌ی مرجع حذف شد — یک جلسه یک نشست است.
//  • `ScrollArea` ی رادیکس استفاده نشد چون `scrollTo` ی پیمایش خودکار به
//    ref مستقیم نیاز دارد (همان استدلال transcript-column.tsx).
//  • جستجوی فیلتری ساده روی آرایه‌ی تکه‌ها — debounce نه، چون آرایه
//    client-side است و بازرندر مستقیم کافی است.
//  • پخش صوت: `<audio>` مخفی با ref؛ هر قطعه presigned GET کوتاه‌عمر (۵
//    دقیقه)؛ پایان قطعه ⇒ قطعه‌ی بعد بارگذاری می‌شود.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ScissorsLineDashed } from 'lucide-react'
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIcon,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  CardTitle,
  Input,
  KeenIcon,
} from '@atlas/ui'
import {
  TRANSCRIPT_AUDIO_DELETED,
  TRANSCRIPT_AUDIO_ERROR,
  TRANSCRIPT_EMPTY,
  TRANSCRIPT_LIVE_ONLY_BANNER,
  TRANSCRIPT_LOAD_ERROR,
  TRANSCRIPT_LOADING,
  TRANSCRIPT_PLAY_PART,
  TRANSCRIPT_RESULTS_SUFFIX,
  TRANSCRIPT_SEARCH_PLACEHOLDER,
  TAB_TRANSCRIPT,
  formatClock,
} from '../_review-strings'
import type { TranscriptApiResponse, TranscriptSegmentRow } from '../_review-types'

interface Props {
  meetingId: string
  /** ISO string — if set, audio buttons are disabled with an explanation. */
  audioDeletedAt: string | null
  /** Total archive parts; 0 means unknown (use segment timestamps to infer). */
  partCount: number
  /**
   * When non-null, the transcript tab should seek to this position (ms from
   * meeting start). Set by review-tabs.tsx when the user clicks a quote
   * timestamp in the items tab. Cleared by calling `onSeekConsumed`.
   */
  seekMs: number | null
  onSeekConsumed: () => void
}

export function ReviewTranscript({ meetingId, audioDeletedAt, partCount, seekMs, onSeekConsumed }: Props) {
  const [data, setData] = useState<TranscriptApiResponse | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [search, setSearch] = useState('')
  const [audioError, setAudioError] = useState<string | null>(null)
  const [currentPart, setCurrentPart] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [loadingPart, setLoadingPart] = useState(false)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const seekAfterLoadRef = useRef<number | null>(null)

  // ── Fetch transcript ───────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const res = await fetch(`/api/meetings/${meetingId}/audio/transcript`)
        if (!res.ok) { setLoadError(true); return }
        const json = (await res.json()) as TranscriptApiResponse
        if (!cancelled) setData(json)
      } catch {
        if (!cancelled) setLoadError(true)
      }
    }
    void load()
    return () => { cancelled = true }
  }, [meetingId])

  // ── External seek (from items tab) ────────────────────────────────────────
  useEffect(() => {
    if (seekMs === null || !data) return
    void loadPartAndSeek(seekMs)
    onSeekConsumed()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seekMs, data])

  // ── Audio part loader ──────────────────────────────────────────────────────
  const loadPartAndSeek = useCallback(async (atMs: number) => {
    if (audioDeletedAt) return
    const partIndex = Math.floor(atMs / 60_000)
    const seekSec = (atMs % 60_000) / 1000
    setAudioError(null)
    setLoadingPart(true)

    try {
      const res = await fetch(`/api/meetings/${meetingId}/audio?part=${partIndex}`)
      if (!res.ok) {
        if (res.status === 410) {
          // audio was deleted between page load and click — just show the message
          setAudioError(TRANSCRIPT_AUDIO_DELETED)
        } else {
          setAudioError(TRANSCRIPT_AUDIO_ERROR)
        }
        setLoadingPart(false)
        return
      }
      const { url } = (await res.json()) as { url: string }

      const audio = audioRef.current
      if (!audio) { setLoadingPart(false); return }

      seekAfterLoadRef.current = seekSec
      audio.src = url
      setCurrentPart(partIndex)
      audio.load()
      // actual play + seek happens in onCanPlay
    } catch {
      setAudioError(TRANSCRIPT_AUDIO_ERROR)
      setLoadingPart(false)
    }
  }, [meetingId, audioDeletedAt])

  // ── Audio element event handlers ──────────────────────────────────────────
  const handleCanPlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    setLoadingPart(false)
    if (seekAfterLoadRef.current !== null) {
      audio.currentTime = seekAfterLoadRef.current
      seekAfterLoadRef.current = null
    }
    void audio.play().catch(() => setAudioError(TRANSCRIPT_AUDIO_ERROR))
  }, [])

  const handlePlay = useCallback(() => setPlaying(true), [])
  const handlePause = useCallback(() => setPlaying(false), [])
  const handleEnded = useCallback(async () => {
    setPlaying(false)
    if (currentPart === null) return
    // Auto-advance to the next part if it exists
    const nextPart = currentPart + 1
    const maxPart = partCount > 0 ? partCount - 1 : currentPart + 10 // generous fallback
    if (nextPart > maxPart) return
    try {
      const res = await fetch(`/api/meetings/${meetingId}/audio?part=${nextPart}`)
      if (!res.ok) return // no more parts — stop silently
      const { url } = (await res.json()) as { url: string }
      const audio = audioRef.current
      if (!audio) return
      seekAfterLoadRef.current = 0
      audio.src = url
      setCurrentPart(nextPart)
      audio.load()
    } catch {
      // end of archive — stop silently
    }
  }, [currentPart, partCount, meetingId])

  const handleAudioError = useCallback(() => {
    setLoadingPart(false)
    setPlaying(false)
    setAudioError(TRANSCRIPT_AUDIO_ERROR)
  }, [])

  // ── Filtered segments ──────────────────────────────────────────────────────
  const segments: TranscriptSegmentRow[] = data?.segments ?? []
  const query = search.trim().toLowerCase()
  const filtered = query
    ? segments.filter((s) => s.text.toLowerCase().includes(query))
    : segments

  const audioDisabled = !!audioDeletedAt

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <Card>
      <CardHeader className="gap-3 py-4">
        <CardHeading>
          <CardTitle>{TAB_TRANSCRIPT}</CardTitle>
        </CardHeading>

        {data?.isLiveOnly && (
          <Alert variant="warning" appearance="light" size="sm">
            <AlertIcon>
              <ScissorsLineDashed className="size-4" />
            </AlertIcon>
            <AlertContent>
              <AlertDescription>{TRANSCRIPT_LIVE_ONLY_BANNER}</AlertDescription>
            </AlertContent>
          </Alert>
        )}

        {audioDisabled && (
          <Alert variant="destructive" appearance="light" size="sm">
            <AlertIcon>
              <KeenIcon icon="information" className="size-4" />
            </AlertIcon>
            <AlertContent>
              <AlertDescription>{TRANSCRIPT_AUDIO_DELETED}</AlertDescription>
            </AlertContent>
          </Alert>
        )}

        {audioError && !audioDisabled && (
          <p className="text-xs text-destructive">{audioError}</p>
        )}

        {/* Audio player state indicator */}
        {currentPart !== null && (playing || loadingPart) && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {loadingPart ? (
              <KeenIcon icon="loading" className="size-3.5 animate-spin" />
            ) : (
              <KeenIcon icon="audio-play" className="size-3.5 text-primary" />
            )}
            <span dir="ltr" className="tabular-nums">
              {loadingPart ? '…' : `part-${String(currentPart).padStart(4, '0')}`}
            </span>
          </div>
        )}
      </CardHeader>

      <CardContent className="pt-0">
        {/* Search box */}
        <div className="mb-4 flex items-center gap-2">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={TRANSCRIPT_SEARCH_PLACEHOLDER}
            className="max-w-sm"
            dir="rtl"
          />
          {query && (
            <span className="text-xs text-muted-foreground">
              {filtered.length} {TRANSCRIPT_RESULTS_SUFFIX}
            </span>
          )}
        </div>

        {/* Loading / error / empty states */}
        {!data && !loadError && (
          <p className="py-10 text-center text-sm text-muted-foreground">{TRANSCRIPT_LOADING}</p>
        )}
        {loadError && (
          <p className="py-10 text-center text-sm text-destructive">{TRANSCRIPT_LOAD_ERROR}</p>
        )}
        {data && filtered.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {query ? `«${search}» یافت نشد.` : TRANSCRIPT_EMPTY}
          </p>
        )}

        {/* Timeline */}
        {filtered.length > 0 && (
          <div className="space-y-5">
            {filtered.map((seg, idx) => {
              const isLast = idx === filtered.length - 1
              const activePart = Math.floor(seg.startMs / 60_000)
              const isActive =
                currentPart !== null &&
                currentPart === activePart &&
                !audioDisabled

              return (
                <div key={`${seg.startMs}-${idx}`} className="relative flex gap-3">
                  {/* Timeline node */}
                  <span
                    className={`relative flex size-6 shrink-0 items-center justify-center rounded-md border ${
                      isActive ? 'border-primary bg-primary/10' : 'border-border bg-background'
                    }`}
                  >
                    {!isLast && (
                      <span className="absolute top-6 start-2.5 h-full min-h-5 w-px bg-border" />
                    )}
                    <span
                      className={`size-1.5 rounded-full ${
                        isActive ? 'bg-primary' : 'bg-muted-foreground'
                      }`}
                    />
                  </span>

                  <div className="flex grow flex-col gap-0.5">
                    {/* Timestamp — clicking loads the part and seeks */}
                    <button
                      type="button"
                      disabled={audioDisabled || loadingPart}
                      title={TRANSCRIPT_PLAY_PART}
                      className={`w-fit font-mono text-[11px] tabular-nums transition-colors ${
                        audioDisabled
                          ? 'cursor-not-allowed text-muted-foreground/50'
                          : 'cursor-pointer text-muted-foreground hover:text-primary hover:underline'
                      }`}
                      dir="ltr"
                      onClick={() => { if (!audioDisabled && !loadingPart) void loadPartAndSeek(seg.startMs) }}
                    >
                      [{formatClock(seg.startMs)}]
                    </button>

                    {/* Segment text — highlight query */}
                    {query ? (
                      <HighlightedText text={seg.text} query={query} />
                    ) : (
                      <p className="text-sm leading-7 text-foreground">{seg.text}</p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>

      {/* Hidden audio element */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio
        ref={audioRef}
        className="hidden"
        onCanPlay={handleCanPlay}
        onPlay={handlePlay}
        onPause={handlePause}
        onEnded={() => { void handleEnded() }}
        onError={handleAudioError}
      />
    </Card>
  )
}

// ── Helper: highlight query terms in text ────────────────────────────────────

function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query) return <p className="text-sm leading-7 text-foreground">{text}</p>
  const lower = text.toLowerCase()
  const idx = lower.indexOf(query)
  if (idx === -1) return <p className="text-sm leading-7 text-muted-foreground/50">{text}</p>

  const before = text.slice(0, idx)
  const match = text.slice(idx, idx + query.length)
  const after = text.slice(idx + query.length)

  return (
    <p className="text-sm leading-7 text-foreground">
      {before}
      <mark className="rounded bg-yellow-200 px-0.5 dark:bg-yellow-800">{match}</mark>
      {after}
    </p>
  )
}
