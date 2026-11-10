// خطاهای کلاینت ERPNext — همه از ErpError مشتق می‌شوند تا `instanceof ErpError` کار کند.
// هیچ‌کدام secret (apiKey/apiSecret) را در message یا هر فیلد دیگر نگه نمی‌دارند.

export interface ErpErrorOptions {
  status?: number
  code?: string
  excType?: string
  serverMessages?: string[]
}

export class ErpError extends Error {
  readonly status?: number
  readonly code?: string
  readonly excType?: string
  readonly serverMessages?: string[]

  constructor(message: string, options: ErpErrorOptions = {}) {
    super(message)
    this.name = 'ErpError'
    this.status = options.status
    this.code = options.code
    this.excType = options.excType
    this.serverMessages = options.serverMessages
  }
}

/** 502/503/504، timeout، خطاهای اتصال (مثل ECONNREFUSED) — یعنی خود ERP در دسترس نیست. */
export class ErpUnavailableError extends ErpError {
  constructor(options: ErpErrorOptions = {}) {
    super('ERP در دسترس نیست', { ...options, code: options.code ?? 'ERP_UNAVAILABLE' })
    this.name = 'ErpUnavailableError'
  }
}

/** 401/403 — توکن/کلید نامعتبر یا بدون دسترسی. */
export class ErpAuthError extends ErpError {
  constructor(options: ErpErrorOptions = {}) {
    super('ERP احراز هویت را رد کرد', { ...options, code: options.code ?? 'ERP_AUTH_FAILED' })
    this.name = 'ErpAuthError'
  }
}

/** 404 یا exc_type === 'DoesNotExistError'. */
export class ErpNotFoundError extends ErpError {
  constructor(options: ErpErrorOptions = {}) {
    super('رکورد ERP یافت نشد', { ...options, code: options.code ?? 'ERP_NOT_FOUND' })
    this.name = 'ErpNotFoundError'
  }
}

/** 417 یا exc_type === 'ValidationError' — پیام از _server_messages ی فرپی (دوبار رمزشده) است. */
export class ErpValidationError extends ErpError {
  constructor(message: string, options: ErpErrorOptions = {}) {
    super(message, { ...options, code: options.code ?? 'ERP_VALIDATION_FAILED' })
    this.name = 'ErpValidationError'
  }
}

export function isErpUnavailable(error: unknown): error is ErpUnavailableError {
  return error instanceof ErpUnavailableError
}

/**
 * `_server_messages` ی فرپی رشته‌ای JSON است که آرایه‌ای از رشته‌های JSON دیگر را حمل می‌کند
 * (هرکدام شیء `{message, title, ...}`) — یعنی دوبار رمزگذاری. مقاوم در برابر هر دو حالت —
 * اگر لایه‌ی داخلی JSON نبود، رشته‌ی خام را نگه می‌داریم تا پیام گم نشود.
 */
export function parseServerMessages(raw: unknown): string[] {
  if (typeof raw !== 'string' || raw.length === 0) return []
  let outer: unknown
  try {
    outer = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(outer)) return []
  const messages: string[] = []
  for (const item of outer) {
    if (typeof item !== 'string') continue
    try {
      const inner = JSON.parse(item) as unknown
      if (inner && typeof inner === 'object' && typeof (inner as { message?: unknown }).message === 'string') {
        messages.push((inner as { message: string }).message)
        continue
      }
    } catch {
      // not JSON — fall through to keep the raw string
    }
    if (item.length > 0) messages.push(item)
  }
  return messages
}
