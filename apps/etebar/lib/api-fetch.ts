export async function apiFetch(url: string, options?: RequestInit) {
  const res = await fetch(url, options)
  const text = await res.text()
  let json: any
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    throw new Error(`پاسخ نامعتبر از سرور (${res.status})`)
  }
  if (!res.ok) throw new Error(json?.error ?? `خطای سرور (${res.status})`)
  return json
}
