// app/api/voice/transcribe — رونویسی گفتار فارسی برای DictationButton ی @atlas/voice (VKL-M10).
// همان قرارداد smart-org (GET ⇒ پیکربندی، POST multipart با فیلد `audio` ⇒ { text })، بی بایگانی S3.
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { createTranscriberClient, release, sniffAudio, TranscriberError, tryAcquire, voiceApiError } from '@atlas/voice/server'

export const dynamic = 'force-dynamic'

const MAX_BYTES = 8 * 1024 * 1024
const MAX_SECONDS = 120

const configured = () => Boolean(process.env.VAKIL_YAR_TRANSCRIBER_URL && process.env.VAKIL_YAR_TRANSCRIBER_TOKEN)

export async function GET() {
  const user = await currentUser()
  return NextResponse.json({
    enabled: Boolean(user?.id) && configured(),
    maxBytes: MAX_BYTES,
    maxSeconds: MAX_SECONDS,
    retentionDays: 0,
  })
}

export async function POST(req: NextRequest) {
  const user = await currentUser()
  if (!user?.id) {
    return NextResponse.json(voiceApiError('voice_not_allowed', 401, 'نشست شما منقضی شده است.'), { status: 401 })
  }
  if (!configured()) {
    return NextResponse.json(voiceApiError('voice_not_configured', 503), { status: 503 })
  }
  if (!tryAcquire(user.id)) {
    return NextResponse.json(voiceApiError('in_flight', 429), { status: 429 })
  }
  try {
    if (Number(req.headers.get('content-length') || 0) > MAX_BYTES) {
      return NextResponse.json(voiceApiError('payload_too_large', 413), { status: 413 })
    }
    let form: FormData
    try {
      form = await req.formData()
    } catch {
      return NextResponse.json(voiceApiError('bad_request', 400, 'بدنه‌ی درخواست خوانده نشد.'), { status: 400 })
    }
    const file = form.get('audio')
    if (!(file instanceof File)) {
      return NextResponse.json(voiceApiError('bad_request', 400, 'فایل صوتی یافت نشد.'), { status: 400 })
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(voiceApiError('payload_too_large', 413), { status: 413 })
    }
    const bytes = Buffer.from(await file.arrayBuffer())
    const sniffed = sniffAudio(bytes)
    if (!sniffed) {
      return NextResponse.json(voiceApiError('not_audio', 415), { status: 415 })
    }
    const client = createTranscriberClient({
      url: process.env.VAKIL_YAR_TRANSCRIBER_URL,
      token: process.env.VAKIL_YAR_TRANSCRIBER_TOKEN,
    })
    try {
      const result = await client.transcribe(bytes, { ext: sniffed.ext, signal: req.signal })
      return NextResponse.json({ text: result.text, model: result.model, durationMs: result.durationMs })
    } catch (err) {
      const e = err instanceof TranscriberError ? err : new TranscriberError('upstream_error', 502, 'خطای ناشناخته.')
      const known = ['model_unavailable', 'busy', 'timeout', 'decode_failed', 'payload_too_large', 'insufficient_memory']
      const code = (known.includes(e.code) ? e.code : 'upstream_error') as Parameters<typeof voiceApiError>[0]
      return NextResponse.json(voiceApiError(code, e.status, e.message), { status: e.status })
    }
  } finally {
    release(user.id)
  }
}
