export interface ErpAuth {
  apiKey: string
  apiSecret: string
}

export interface ErpClientConfig {
  baseUrl: string
  /** هدر Host/X-Frappe-Site-Name — برای multi-site بودن سایت ERPNext. */
  host?: string
  auth: ErpAuth
  /** پیش‌فرض ۸۰۰۰ms. */
  timeoutMs?: number
  /** تعداد تلاش دوباره (فقط GET، فقط روی ErpUnavailableError). پیش‌فرض ۲. */
  retries?: number
  /** برای تست — پیش‌فرض fetch سراسری ی Node. */
  fetch?: typeof fetch
}

export interface GetListOptions {
  fields?: string[]
  filters?: unknown
  orFilters?: unknown
  orderBy?: string
  limit?: number
  start?: number
}

export interface CallMethodOptions {
  httpMethod?: 'GET' | 'POST'
}

export interface ErpClient {
  getList<T = Record<string, unknown>>(doctype: string, options?: GetListOptions): Promise<T[]>
  getDoc<T = Record<string, unknown>>(doctype: string, name: string): Promise<T>
  insert<T = Record<string, unknown>>(doctype: string, doc: Record<string, unknown>): Promise<T>
  update<T = Record<string, unknown>>(doctype: string, name: string, patch: Record<string, unknown>): Promise<T>
  callMethod<T = unknown>(method: string, args?: Record<string, unknown>, options?: CallMethodOptions): Promise<T>
  getCount(doctype: string, filters?: unknown): Promise<number>
}
