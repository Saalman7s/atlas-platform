'use client'

import { useState } from 'react'
import { Button, Card, CardContent, CardHeader, CardTitle, KeenIcon } from '@atlas/ui'
import { DictationButton } from '@atlas/voice/client'
import { AiChat } from '../assistant/components/ai-chat'

const SAMPLE =
  'امروز جلسه‌ی پرونده‌ی مطالبه‌ی وجه چک شرکت پترو صنعت خراسان در شعبه‌ی ۱۲ برگزار شد. قاضی از ما خواست اصل چک و گواهی عدم پرداخت بانک را ارائه کنیم. طرف مقابل ادعای پرداخت بخشی از مبلغ را داشت ولی مدرکی نداشت. جلسه‌ی بعد حدوداً سه هفته دیگر است. باید تا آخر هفته با موکل تماس بگیرم و رسید واریزهای قبلی را بگیرم و لایحه‌ی تکمیلی را آماده کنم. خانم مرادی هم دادخواست تأمین خواسته را بررسی کند.'

export function VoiceNote() {
  const [text, setText] = useState('')
  const [run, setRun] = useState<{ key: number; prompt: string } | null>(null)
  const [micError, setMicError] = useState<string | null>(null)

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
            placeholder="دکمه‌ی میکروفون را بزنید و صحبت کنید (دوباره بزنید تا متن شود)، یا متن را بنویسید…"
            className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-7 outline-none focus:border-primary"
          />
          {micError && <div className="text-sm text-destructive">{micError}</div>}
          <div className="flex flex-wrap gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-border px-2">
              <DictationButton
                transcribeUrl="/api/voice/transcribe"
                onText={(t) => setText((v) => (v.trim() ? `${v.trimEnd()} ${t}` : t))}
                onError={(m) => setMicError(m)}
              />
              <span className="text-xs text-muted-foreground">ضبط صدا</span>
            </div>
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
