
/**
 * اتصال دستیار هوشمند به درگاه توکن‌دار Ollama (`<GW>/<station>/api/chat`).
 * OLLAMA_STATIONS = فهرست `station:model` جدا با کاما؛ به ترتیب امتحان می‌شوند (اولی سریع‌ترین).
 */
export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

function stations(): { station: string; model: string }[] {
  const raw = process.env.OLLAMA_STATIONS || 'bonyad1:gemma3:latest,office:gemma3:4b'
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const i = s.indexOf(':')
      return { station: s.slice(0, i), model: s.slice(i + 1) }
    })
}

export function aiConfigured(): boolean {
  return Boolean(process.env.OLLAMA_GW_URL && process.env.OLLAMA_GW_TOKEN)
}

/** پاسخ را به‌صورت جریان متن ساده برمی‌گرداند؛ اگر ایستگاه اول در ۲۵ ثانیه وصل نشد، بعدی. */
export async function streamChat(messages: ChatMessage[]): Promise<ReadableStream<Uint8Array>> {
  const base = (process.env.OLLAMA_GW_URL || '').replace(/\/$/, '')
  const token = process.env.OLLAMA_GW_TOKEN || ''
  let lastErr: unknown = null

  for (const { station, model } of stations()) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 25000)
    try {
      const res = await fetch(`${base}/${station}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          model,
          stream: true,
          messages,
          options: { temperature: 0.4 },
        }),
        signal: ctrl.signal,
      })
      clearTimeout(timer)
      if (!res.ok || !res.body) {
        lastErr = new Error(`${station}: HTTP ${res.status}`)
        continue
      }
      return ndjsonToText(res.body)
    } catch (e) {
      clearTimeout(timer)
      lastErr = e
    }
  }
  throw lastErr ?? new Error('no station')
}

function ndjsonToText(body: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  let buf = ''
  const reader = body.getReader()
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read()
      if (done) {
        controller.close()
        return
      }
      buf += decoder.decode(value, { stream: true })
      const lines = buf.split('\n')
      buf = lines.pop() ?? ''
      for (const line of lines) {
        if (!line.trim()) continue
        try {
          const j = JSON.parse(line) as { message?: { content?: string } }
          const t = j.message?.content
          if (t) controller.enqueue(encoder.encode(t))
        } catch {
          /* خط ناقص */
        }
      }
    },
    cancel() {
      reader.cancel()
    },
  })
}

/** پاسخ غیرجریانی با خروجی JSON (format: json ی Ollama) — برای استخراج اقدام. */
export async function chatJson<T>(messages: ChatMessage[]): Promise<T | null> {
  const base = (process.env.OLLAMA_GW_URL || '').replace(/\/$/, '')
  const token = process.env.OLLAMA_GW_TOKEN || ''
  for (const { station, model } of stations()) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 30000)
    try {
      const res = await fetch(`${base}/${station}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ model, stream: false, format: 'json', messages, options: { temperature: 0 } }),
        signal: ctrl.signal,
      })
      clearTimeout(timer)
      if (!res.ok) continue
      const j = (await res.json()) as { message?: { content?: string } }
      return JSON.parse(j.message?.content || 'null') as T
    } catch {
      clearTimeout(timer)
    }
  }
  return null
}
