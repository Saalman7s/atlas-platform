export async function apiFetch(url: string, options?: RequestInit) {
  const res = await fetch(url, options)
  const text = await res.text()
  let json: any
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    throw new Error(`پاسخ نامعتبر از سرور (${res.status})`)
  }
  if (!res.ok) {
    const err = new Error(json?.error ?? `خطای سرور (${res.status})`) as Error & {
      existingRequestId?: string
      existingRequestStatus?: string
    }
    if (json?.existingRequestId) err.existingRequestId = json.existingRequestId
    if (json?.existingRequestStatus) err.existingRequestStatus = json.existingRequestStatus
    throw err
  }
  return json
}
