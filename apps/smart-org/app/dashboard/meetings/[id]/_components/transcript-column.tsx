'use client'

// Source: vendor/metronic/metronic-tailwind-react-concepts/app/crm/company/
// company-records-activity.tsx — خط زمانی: هر ردیف `relative flex gap-3`
// با یک نشان گرد در ابتدا و یک خط عمودی ی `absolute w-px bg-border` که
// ردیف‌ها را به هم وصل می‌کند (خط ۱۹۵–۲۲۵ ی مرجع).
//
// drift های عمدی:
//  • `Avatar` ی گوینده ⇒ نشان زمان `[mm:ss]`. متن زنده گوینده ندارد
//    (تشخیص گوینده §۷ «آنچه ساخته نمی‌شود» است)، و زمان همان چیزی است که
//    کاربر برای برگشتن به صوت لازم دارد.
//  • خط عمودی از `left-2.5` به `start-2.5` رفت (قاعده‌ی ۸ ی RTL).
//  • گروه‌بندی ماهانه با `Collapsible` ی مرجع حذف نشده بلکه معنا عوض شده:
//    یک جلسه یک نشست است، پس گروه‌بندی لازم نیست؛ جایش ردیف «جاافتاده» آمد.
//  • `ScrollArea` ی رادیکس استفاده نشد و جایش یک `div` ی
//    `overflow-y-auto` آمد: پیمایش خودکار به `scrollTop`/`scrollHeight` ی
//    خود عنصر پیمایش‌شونده نیاز دارد و viewport ی `ScrollArea` از بیرون ref
//    نمی‌دهد. (در فهرست و Sheet همان `ScrollArea` ی مشترک به‌کار رفته.)
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ScissorsLineDashed } from 'lucide-react'
import { Alert, AlertContent, AlertDescription, AlertIcon, Badge, Button, Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { GAP_LABEL, LOCAL_GAP_HINT, RAW_TRANSCRIPT_NOTE, formatClock } from '../../_strings'
import type { SegmentRow } from '../../_types'
import { TypingText } from './typing-text'

interface Props {
  segments: SegmentRow[]
  /** ids rendered on the server — no typing effect for those. */
  prerenderedIds: Set<string>
  /** `true` while recording: shows the «در حال شنیدن» placeholder. */
  listening: boolean
}

/** فاصله‌ی ته ستون که «پایین هستیم» حساب می‌شود. */
const BOTTOM_THRESHOLD_PX = 56

export function TranscriptColumn({ segments, prerenderedIds, listening }: Props) {
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const [autoScroll, setAutoScroll] = useState(true)

  const scrollToBottom = useCallback(() => {
    const el = viewportRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [])

  const handleScroll = useCallback(() => {
    const el = viewportRef.current
    if (!el) return
    // کاربر بالا رفت ⇒ پیمایش خودکار می‌ایستد تا خودش برگردد (§۲ «پیمایش
    // خودکار»، با همین قید که وگرنه خواندن متن قبلی ممکن نیست).
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight
    setAutoScroll(distance <= BOTTOM_THRESHOLD_PX)
  }, [])

  // `useLayoutEffect` نه `useEffect`: پیش از نقاشی مرورگر پایین می‌رویم تا
  // ردیف تازه نپرد.
  useLayoutEffect(() => {
    if (autoScroll) scrollToBottom()
  }, [segments.length, autoScroll, scrollToBottom])

  // ردیف در حال تایپ هم قد عوض می‌کند؛ تا تایپ تمام نشده هر ۱۰۰ms پایین می‌مانیم.
  useEffect(() => {
    if (!autoScroll || !listening) return
    const timer = setInterval(scrollToBottom, 200)
    return () => clearInterval(timer)
  }, [autoScroll, listening, scrollToBottom])

  const resume = useCallback(() => {
    setAutoScroll(true)
    scrollToBottom()
  }, [scrollToBottom])

  return (
    <Card className="flex min-h-[26rem] flex-col lg:h-[calc(100dvh-13rem)]">
      <CardHeader className="flex-col items-stretch gap-2.5 py-4">
        <CardHeading>
          <CardTitle>متن زنده</CardTitle>
        </CardHeading>
        {/* §۶: متن زنده خام است — برچسب ثابت، نه toast ی گذرا. */}
        <Alert variant="warning" appearance="light" size="sm">
          <AlertIcon>
            <ScissorsLineDashed className="size-4" />
          </AlertIcon>
          <AlertContent>
            <AlertDescription>{RAW_TRANSCRIPT_NOTE}</AlertDescription>
          </AlertContent>
        </Alert>
      </CardHeader>
      <CardContent className="relative grow overflow-hidden p-0">
        <div
          ref={viewportRef}
          onScroll={handleScroll}
          className="h-full overflow-y-auto px-5 py-4"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
        >
          {segments.length === 0 && !listening && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              هنوز متنی ثبت نشده. با دکمه‌ی «شروع ضبط» بالا شروع کنید.
            </p>
          )}

          <div className="space-y-5">
            {segments.map((segment, index) => {
              const isLast = index === segments.length - 1
              if (segment.gap) {
                return (
                  <div key={segment.id} className="relative flex gap-3">
                    <span className="relative flex size-6 shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-muted">
                      {!isLast && <span className="absolute top-6 start-2.5 h-full min-h-5 w-px bg-border" />}
                      <ScissorsLineDashed className="size-3 text-muted-foreground" />
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <Badge variant="secondary" size="sm" className="w-fit">
                        {GAP_LABEL}
                        {segment.startMs >= 0 && (
                          <span className="ms-1 tabular-nums" dir="ltr">
                            [{formatClock(segment.startMs)}]
                          </span>
                        )}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">{LOCAL_GAP_HINT}</span>
                    </div>
                  </div>
                )
              }

              return (
                <div key={segment.id} className="relative flex gap-3">
                  <span className="relative flex size-6 shrink-0 items-center justify-center rounded-md border border-border bg-background">
                    {!isLast && <span className="absolute top-6 start-2.5 h-full min-h-5 w-px bg-border" />}
                    <span className="size-1.5 rounded-full bg-primary" />
                  </span>
                  <div className="flex grow flex-col gap-0.5">
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground" dir="ltr">
                      [{formatClock(segment.startMs)}]
                    </span>
                    <p className="text-sm leading-7 text-foreground">
                      <TypingText text={segment.text} animate={!prerenderedIds.has(segment.id)} />
                    </p>
                  </div>
                </div>
              )
            })}

            {listening && (
              <div className="flex items-center gap-2 ps-1 text-xs text-muted-foreground">
                <span className="flex gap-1">
                  <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:0ms]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:120ms]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:240ms]" />
                </span>
                در حال شنیدن…
              </div>
            )}
          </div>
        </div>

        {!autoScroll && (
          <Button
            size="sm"
            variant="mono"
            onClick={resume}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 shadow-lg"
          >
            <ArrowDown className="size-3.5" />
            پیمایش خودکار
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
