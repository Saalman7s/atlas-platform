'use client'

import { useEffect, useRef, useState } from 'react'
import { Button, Card, CardContent, CardHeader, CardTitle, KeenIcon } from '@atlas/ui'
import { AiChat } from '../assistant/components/ai-chat'

const SAMPLE =
  'امروز جلسه‌ی پرونده‌ی مطالبه‌ی وجه چک شرکت پترو صنعت خراسان در شعبه‌ی ۱۲ برگزار شد. قاضی از ما خواست اصل چک و گواهی عدم پرداخت بانک را ارائه کنیم. طرف مقابل ادعای پرداخت بخشی از مبلغ را داشت ولی مدرکی نداشت. جلسه‌ی بعد حدوداً سه هفته دیگر است. باید تا آخر هفته با موکل تماس بگیرم و رسید واریزهای قبلی را بگیرم و لایحه‌ی تکمیلی را آماده کنم. خانم مرادی هم دادخواست تأمین خواسته را بررسی کند.'

type SR = {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
}

export function VoiceNote() {
  const [text, setText] = useState('')
  const [run, setRun] = useState<{ key: number; prompt: string } | null>(null)
  const [canMic, setCanMic] = useState(false)
  const [listening, setListening] = useState(false)
  const [micError, setMicError] = useState<string | null>(null)
  const recRef = useRef<SR | null>(null)

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }
    setCanMic(Boolean((w.SpeechRecognition || w.webkitSpeechRecognition) && window.isSecureContext))
  }, [])

  function toggleMic() {
    if (listening) {
      recRef.current?.stop()
      return
    }
    const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Ctor) return
    const rec = new Ctor()
    rec.lang = 'fa-IR'
    rec.continuous = true
    rec.interimResults = false
    rec.onresult = (e) => {
      let add = ''
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) add += e.results[i][0].transcript + ' '
      if (add) setText((t) => (t ? t + ' ' : '') + add.trim())
    }
    rec.onerror = (e) => setMicError(`ضبط صدا ممکن نشد (${e.error})`)
    rec.onend = () => setListening(false)
    recRef.current = rec
    setMicError(null)
    rec.start()
    setListening(true)
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <KeenIcon icon="microphone-2" className="text-base text-primary" />
            یادداشت پس از جلسه
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={() => setText(SAMPLE)}>
            نمونه‌ی یادداشت
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder={canMic ? 'دکمه‌ی میکروفون را بزنید و صحبت کنید، یا متن را بنویسید…' : 'متن یادداشت جلسه را بنویسید یا با تایپ صوتی گوشی وارد کنید…'}
            className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-7 outline-none focus:border-primary"
          />
          {micError && <div className="text-sm text-destructive">{micError}</div>}
          <div className="flex flex-wrap gap-2">
            {canMic && (
              <Button variant={listening ? 'destructive' : 'outline'} onClick={toggleMic}>
                <KeenIcon icon="microphone-2" />
                {listening ? 'پایان ضبط' : 'ضبط صدا'}
              </Button>
            )}
            <Button
              disabled={!text.trim()}
              onClick={() => setRun({ key: Date.now(), prompt: text.trim() })}
            >
              <KeenIcon icon="technology-2" />
              تبدیل به صورت‌جلسه و اقدامات
            </Button>
          </div>
        </CardContent>
      </Card>

      {run && (
        <AiChat
          key={run.key}
          title="صورت‌جلسه‌ی هوشمند"
          subtitle="خلاصه، تصمیم‌ها و اقدامات بعدی از یادداشت شما"
          autoPrompt={{ prompt: run.prompt, mode: 'note' }}
          placeholder="پرسش یا اصلاح درباره‌ی این یادداشت…"
        />
      )}
    </div>
  )
}
