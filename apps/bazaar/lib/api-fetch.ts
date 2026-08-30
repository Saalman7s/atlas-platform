// تنها پیاده‌سازی fetch سمت کلاینت. تا ۱۴۰۵/۰۶/۰۹ همین تابع ۱۵ بار در هوک‌های مختلف
// کپی شده بود، با پیام‌های خطای کمی متفاوت («پاسخ نامعتبر» / «پاسخ نامعتبر از سرور»)
// که یعنی اپراتور بسته به این‌که کدام صفحه بود پیام متفاوتی می‌دید.
'use client'

export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options)
  const text = await res.text()
  let json: unknown
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    throw new Error(`پاسخ نامعتبر از سرور (${res.status})`)
  }
  if (!res.ok) {
    const message = (json as { error?: string } | null)?.error ?? `خطای سرور (${res.status})`
    throw new Error(message)
  }
  return json as T
}

/** کمکی برای درخواست‌های JSON — بدنه و هدر را با هم می‌بندد. */
export function jsonBody(method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', body: unknown): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}
