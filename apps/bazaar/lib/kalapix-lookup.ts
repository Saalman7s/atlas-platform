// Source: apps/kalapix/app/api/kalapix/[...path]/route.ts (الگوی فراخوانی سرور-به-سرور به
// kalapix-api روی شبکهٔ داخلی داکر). فاز ۱۴ (docs/bazaar/features/hypermarket-kalapix-lookup.md
// بند ۴): کالاپیکس فقط از شبکهٔ داخلی در دسترس است، پس این فراخوانی همیشه سمت سرور بازار
// انجام می‌شود، نه از مرورگر اپراتور.
function getKalapixApiBase(): string {
  return process.env['KALAPIX_API_BASE_URL'] ?? 'http://localhost:4020'
}

// تایم‌اوت کوتاه — شبکهٔ داخلی داکر است، اگر کالاپیکس کند/خاموش باشد نباید ثبت دستی
// کالای بازار را قفل کند (بند ۴ و معیار پذیرش بند ۶)
const LOOKUP_TIMEOUT_MS = 3000

export interface KalapixLookupResult {
  found: boolean
  name?: string
  rawBrand?: string
  description?: string
}

interface KalapixProductResponse {
  name?: string
  rawBrand?: string
  description?: string
}

export async function lookupKalapixProduct(barcode: string): Promise<KalapixLookupResult> {
  const base = getKalapixApiBase().replace(/\/+$/, '')
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS)

  try {
    const res = await fetch(`${base}/api/v1/products/${encodeURIComponent(barcode)}`, {
      cache: 'no-store',
      signal: controller.signal,
    })

    if (res.status === 404) return { found: false }
    if (!res.ok) {
      console.error(`[kalapix-lookup] پاسخ غیرمنتظره ${res.status} برای بارکد ${barcode}`)
      return { found: false }
    }

    const data = (await res.json()) as KalapixProductResponse
    return { found: true, name: data.name, rawBrand: data.rawBrand, description: data.description }
  } catch (err) {
    // خطای شبکه/timeout مثل ۴۰۴ رفتار می‌کند — فرم دستی جایگزین می‌شود، کاربر معطل نمی‌ماند
    console.error('[kalapix-lookup] فراخوانی کالاپیکس ناموفق بود', err)
    return { found: false }
  } finally {
    clearTimeout(timeout)
  }
}
