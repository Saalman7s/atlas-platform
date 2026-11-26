// lib/sms/settings.ts
//
// ردیف سراسری `SmsSetting` (scope="global", DESIGN_SUMMARY.md §۱/§۲) — همهٔ خواندن/نوشتن upsert
// روی همین scope است (عادت `SystemSetting`). این فایل تنها جایی است که `apiKeyEnc` رمزگشایی
// می‌شود (برای `lib/sms/resolve.ts`) یا رمزنگاری می‌شود (برای نوشتن). `apiKeyEnc` و کلید صاف هرگز
// از اینجا لاگ نمی‌شوند؛ خطای رمزگشایی فقط با پیام ثابت لاگ می‌شود (بدون مقدار).
import { db } from '@/lib/db'
import { decryptSmsApiKey, encryptSmsApiKey, maskSmsApiKey } from './crypto'
import type { UpdateSmsSettingsValues } from '@/lib/validations/sms'

const GLOBAL_SCOPE = 'global'

/** خواندن داخلی — شامل کلید رمزگشایی‌شده، فقط برای `resolve.ts`. هرگز به پاسخ API پاس ندهید. */
export type SmsSettingsRecord = {
  id: string
  provider: string
  apiKey: string | null
  lineNumber: string | null
  templates: Record<string, number>
  devMode: boolean | null
}

/** خروجی امن برای پاسخ API/UI — هرگز `apiKeyEnc`، هرگز کلید صاف. */
export type SmsSettingsForApi = {
  id: string
  provider: string
  apiKeySet: boolean
  apiKeyMasked: string | null
  lineNumber: string | null
  templates: Record<string, number>
  devMode: boolean | null
}

function upsertGlobalRow() {
  return db.smsSetting.upsert({
    where: { scope: GLOBAL_SCOPE },
    create: { scope: GLOBAL_SCOPE },
    update: {},
  })
}

/** رمزگشایی ایمن — خطا یا مقدار خالی را به `null` تبدیل می‌کند، هرگز throw نمی‌کند. */
function decryptStoredKey(apiKeyEnc: string | null): string | null {
  if (!apiKeyEnc) return null
  try {
    const plaintext = decryptSmsApiKey(apiKeyEnc)
    return plaintext || null
  } catch (err) {
    console.error(
      '[sms/settings] رمزگشایی apiKeyEnc ذخیره‌شده ناموفق بود — provider به fallback محیطی برمی‌گردد.',
      err instanceof Error ? err.message : err,
    )
    return null
  }
}

/**
 * خواندن داخلی (upsert-read) — اگر ردیف نبود می‌سازد، کلید را رمزگشایی می‌کند. امن برای جدول خالی
 * و برای `ETEBAR_SMS_ENC_KEY` ست‌نشده در dev (هشدار یک‌بار در `crypto.ts`، بدون throw).
 */
export async function getSmsSettings(): Promise<SmsSettingsRecord> {
  const row = await upsertGlobalRow()
  return {
    id: row.id,
    provider: row.provider,
    apiKey: decryptStoredKey(row.apiKeyEnc),
    lineNumber: row.lineNumber,
    templates: (row.templates as Record<string, number>) ?? {},
    devMode: row.devMode,
  }
}

/** خواندن امن برای پاسخ API — `apiKeySet` + `apiKeyMasked`، هرگز `apiKeyEnc` و هرگز کلید صاف. */
export async function getSmsSettingsForApi(): Promise<SmsSettingsForApi> {
  const row = await upsertGlobalRow()
  const decrypted = decryptStoredKey(row.apiKeyEnc)
  return {
    id: row.id,
    provider: row.provider,
    apiKeySet: !!row.apiKeyEnc,
    apiKeyMasked: decrypted ? maskSmsApiKey(decrypted) : null,
    lineNumber: row.lineNumber,
    templates: (row.templates as Record<string, number>) ?? {},
    devMode: row.devMode,
  }
}

/**
 * نوشتن تنظیمات — `apiKey` خالی/غایب یعنی «کلید قبلی را دست نزن» (فیلد `apiKeyEnc` اصلاً در
 * `data` نمی‌آید)؛ غیرخالی یعنی رمزنگاری و جای‌گزینی. هیچ‌وقت کلید صاف یا `apiKeyEnc` لاگ نمی‌شود.
 */
export async function updateSmsSettings(
  input: UpdateSmsSettingsValues,
  userId: string,
): Promise<SmsSettingsForApi> {
  const lineNumber = input.lineNumber ? input.lineNumber : null
  const templates = input.templates ?? {}
  const devMode = input.devMode ?? null
  const apiKeyEnc = input.apiKey ? encryptSmsApiKey(input.apiKey) : undefined

  await db.smsSetting.upsert({
    where: { scope: GLOBAL_SCOPE },
    create: {
      scope: GLOBAL_SCOPE,
      provider: input.provider,
      lineNumber,
      templates,
      devMode,
      updatedById: userId,
      ...(apiKeyEnc ? { apiKeyEnc } : {}),
    },
    update: {
      provider: input.provider,
      lineNumber,
      templates,
      devMode,
      updatedById: userId,
      ...(apiKeyEnc ? { apiKeyEnc } : {}),
    },
  })

  return getSmsSettingsForApi()
}
