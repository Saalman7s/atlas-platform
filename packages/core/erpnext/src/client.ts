import { ErpAuthError, ErpError, ErpNotFoundError, ErpUnavailableError, ErpValidationError, parseServerMessages } from './errors'
import type { CallMethodOptions, ErpAuth, ErpClient, ErpClientConfig, GetListOptions } from './types'

const DEFAULT_TIMEOUT_MS = 8000
const DEFAULT_RETRIES = 2
const RETRY_BASE_DELAY_MS = 300

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function buildHeaders(auth: ErpAuth, host: string | undefined, hasBody: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `token ${auth.apiKey}:${auth.apiSecret}`,
    Accept: 'application/json',
  }
  if (hasBody) headers['Content-Type'] = 'application/json'
  if (host) {
    // `Host` خودش در fetch/undici جزو forbidden headers است و نادیده گرفته می‌شود — برای همین
    // X-Frappe-Site-Name هم می‌فرستیم؛ همان چیزی‌ست که Frappe برای تشخیص site چندمستاجری می‌خواند.
    headers['Host'] = host
    headers['X-Frappe-Site-Name'] = host
  }
  return headers
}

function setQueryParam(url: URL, key: string, value: unknown): void {
  if (value === undefined) return
  url.searchParams.set(key, typeof value === 'string' ? value : JSON.stringify(value))
}

/** تبدیل یک خطای HTTP (status != 2xx) به زیرنوع ErpError مناسب — بدون secret در پیام. */
async function toHttpError(res: Response): Promise<ErpError> {
  const status = res.status
  let payload: Record<string, unknown> | undefined
  try {
    payload = (await res.json()) as Record<string, unknown>
  } catch {
    payload = undefined
  }
  const excType = typeof payload?.['exc_type'] === 'string' ? (payload['exc_type'] as string) : undefined
  const serverMessages = parseServerMessages(payload?.['_server_messages'])
  const fallbackMessage =
    serverMessages[0] ??
    (typeof payload?.['message'] === 'string' ? (payload['message'] as string) : undefined) ??
    `درخواست ERP با وضعیت ${status} شکست خورد`

  if (status === 401 || status === 403) {
    return new ErpAuthError({ status, excType, serverMessages })
  }
  if (status === 404 || excType === 'DoesNotExistError') {
    return new ErpNotFoundError({ status, excType, serverMessages })
  }
  if (status === 417 || excType === 'ValidationError') {
    return new ErpValidationError(fallbackMessage, { status, excType, serverMessages })
  }
  if (status === 502 || status === 503 || status === 504) {
    return new ErpUnavailableError({ status, excType, serverMessages })
  }
  return new ErpError(fallbackMessage, { status, excType, serverMessages })
}

/** fetch خودش throw می‌کند (abort/timeout، ECONNREFUSED و...) — همه یعنی ERP در دسترس نیست. */
function toNetworkError(err: unknown): ErpUnavailableError {
  const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : undefined
  return new ErpUnavailableError({ code: code ?? 'ERP_NETWORK_ERROR' })
}

export function createErpClient(config: ErpClientConfig): ErpClient {
  const { baseUrl, host, auth } = config
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const retries = config.retries ?? DEFAULT_RETRIES
  const fetchImpl = config.fetch ?? fetch

  async function singleAttempt<T>(method: string, url: URL, body: unknown): Promise<T> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    let res: Response
    try {
      res = await fetchImpl(url.toString(), {
        method,
        headers: buildHeaders(auth, host, body !== undefined),
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      })
    } catch (err) {
      throw toNetworkError(err)
    } finally {
      clearTimeout(timer)
    }
    if (!res.ok) throw await toHttpError(res)
    const text = await res.text()
    return (text.length > 0 ? JSON.parse(text) : undefined) as T
  }

  /** `canRetry` فقط برای GET صدق می‌کند — POST/PUT هرگز تکرار نمی‌شوند چون یکتا نیستند. */
  async function request<T>(method: string, url: URL, body: unknown, canRetry: boolean): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await singleAttempt<T>(method, url, body)
      } catch (err) {
        const retryable = canRetry && err instanceof ErpUnavailableError && attempt < retries
        if (!retryable) throw err
        await delay(RETRY_BASE_DELAY_MS * 2 ** attempt)
      }
    }
  }

  function resourceUrl(doctype: string, name?: string): URL {
    const path =
      name === undefined
        ? `/api/resource/${encodeURIComponent(doctype)}`
        : `/api/resource/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`
    return new URL(path, baseUrl)
  }

  async function getList<T = Record<string, unknown>>(doctype: string, options: GetListOptions = {}): Promise<T[]> {
    const url = resourceUrl(doctype)
    setQueryParam(url, 'fields', options.fields)
    setQueryParam(url, 'filters', options.filters)
    setQueryParam(url, 'or_filters', options.orFilters)
    if (options.orderBy !== undefined) url.searchParams.set('order_by', options.orderBy)
    if (options.limit !== undefined) url.searchParams.set('limit_page_length', String(options.limit))
    if (options.start !== undefined) url.searchParams.set('limit_start', String(options.start))
    const data = await request<{ data: T[] }>('GET', url, undefined, true)
    return data.data
  }

  async function getDoc<T = Record<string, unknown>>(doctype: string, name: string): Promise<T> {
    const data = await request<{ data: T }>('GET', resourceUrl(doctype, name), undefined, true)
    return data.data
  }

  async function insert<T = Record<string, unknown>>(doctype: string, doc: Record<string, unknown>): Promise<T> {
    const data = await request<{ data: T }>('POST', resourceUrl(doctype), doc, false)
    return data.data
  }

  async function update<T = Record<string, unknown>>(doctype: string, name: string, patch: Record<string, unknown>): Promise<T> {
    const data = await request<{ data: T }>('PUT', resourceUrl(doctype, name), patch, false)
    return data.data
  }

  async function callMethod<T = unknown>(method: string, args?: Record<string, unknown>, options: CallMethodOptions = {}): Promise<T> {
    const httpMethod = options.httpMethod ?? 'POST'
    const url = new URL(`/api/method/${encodeURIComponent(method)}`, baseUrl)
    const isGet = httpMethod === 'GET'
    if (isGet && args) {
      for (const [key, value] of Object.entries(args)) setQueryParam(url, key, value)
    }
    const body = isGet ? undefined : args
    const data = await request<{ message: T }>(httpMethod, url, body, isGet)
    return data.message
  }

  async function getCount(doctype: string, filters?: unknown): Promise<number> {
    return callMethod<number>(
      'frappe.client.get_count',
      { doctype, filters: filters !== undefined ? JSON.stringify(filters) : undefined },
      { httpMethod: 'GET' },
    )
  }

  return { getList, getDoc, insert, update, callMethod, getCount }
}
