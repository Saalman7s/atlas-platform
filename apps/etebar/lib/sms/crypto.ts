// lib/sms/crypto.ts
//
// AES-256-GCM for `SmsSetting.apiKeyEnc` (ETB-M28 card 03). No crypto helper for this exists in
// etebar — `@atlas/crypto`'s `AesGcmService` (`packages/core/crypto/src/aes-gcm.service.ts`) does
// exactly this, but it is `@Injectable()`-decorated for NestJS DI and is not a dependency of this
// app (`apps/etebar/package.json` is not this card's to edit — adding the package would need a
// `pnpm install` this card is not allowed to run). `node:crypto` directly, per the card.
//
// The wire format is copied byte-for-byte from that service
// (`encv1:<ivHex>:<authTagHex>:<ciphertextHex>`) rather than invented fresh — the same decision
// already made once in `apps/smart-org/lib/ai/crypto.ts` — so a ciphertext produced by any of the
// three is readable by the others if they are ever unified.
//
// Unlike smart-org's version, `decryptSmsApiKey` keeps a **plaintext passthrough**: a value that
// does not start with `encv1:` is returned as-is. `SmsSetting.apiKeyEnc` is a brand-new column with
// no pre-encryption history, but a manually-written DB row or a seed script must not become
// unreadable because of it — see DESIGN_SUMMARY.md §۲.
//
// 🔴 Never hold a decrypted key in a module-level variable, return it in an HTTP response, or log
// it. `maskSmsApiKey` is the only function allowed to turn a decrypted key into a string bound for
// a response.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12
const ENCRYPTED_PREFIX = 'encv1:'
const DEV_FALLBACK_SECRET = 'etebar-sms-dev-insecure-default-key-do-not-use-in-prod'

// فقط یک‌بار در کل عمر پردازش هشدار بده — نه هر بار که encrypt/decrypt صدا زده می‌شود.
let warnedMissingKey = false

function deriveKey(): Buffer {
  const secret = process.env.ETEBAR_SMS_ENC_KEY
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'lib/sms/crypto: ETEBAR_SMS_ENC_KEY تنظیم نشده — در production رمزنگاری کلید پیامک اجباری است.',
      )
    }
    if (!warnedMissingKey) {
      warnedMissingKey = true
      console.warn(
        '[lib/sms/crypto] ETEBAR_SMS_ENC_KEY تنظیم نشده؛ از مقدار توسعه‌ای پیش‌فرض (ناامن) استفاده می‌شود.',
      )
    }
    return createHash('sha256').update(DEV_FALLBACK_SECRET).digest()
  }
  return createHash('sha256').update(secret).digest()
}

/** تشخیص اینکه مقدار با قالب `encv1:` رمزنگاری شده یا کلید صاف (قدیمی/دست‌نویس) است. */
export function isEncryptedSmsApiKey(value: string): boolean {
  return value.startsWith(ENCRYPTED_PREFIX)
}

/** رمزنگاری کلید API پیامک برای ذخیره در `SmsSetting.apiKeyEnc`. */
export function encryptSmsApiKey(plaintext: string): string {
  const key = deriveKey()
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, key, iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()
  return `${ENCRYPTED_PREFIX}${iv.toString('hex')}:${authTag.toString('hex')}:${ciphertext.toString('hex')}`
}

/**
 * رمزگشایی `SmsSetting.apiKeyEnc`. مقدار بدون پیشوند `encv1:` صاف برگردانده می‌شود (passthrough) —
 * نه خطا — تا یک ردیف دست‌نویس یا seed‌شده هم خوانا بماند (برخلاف `apps/smart-org/lib/ai/crypto.ts`
 * که این ستون سابقهٔ پیش از رمزنگاری ندارد).
 */
export function decryptSmsApiKey(value: string): string {
  if (!isEncryptedSmsApiKey(value)) {
    return value
  }
  const [ivHex, authTagHex, ciphertextHex] = value.slice(ENCRYPTED_PREFIX.length).split(':')
  if (!ivHex || !authTagHex || !ciphertextHex) {
    throw new Error('lib/sms/crypto: قالب رمزنگاری‌شده نامعتبر است.')
  }
  const key = deriveKey()
  const iv = Buffer.from(ivHex, 'hex')
  const authTag = Buffer.from(authTagHex, 'hex')
  const ciphertext = Buffer.from(ciphertextHex, 'hex')
  const decipher = createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(authTag)
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()])
  return plaintext.toString('utf8')
}

/**
 * ماسک کلید API برای پاسخ API/نمایش UI — تنها تابعی که اجازه دارد کلید رمزگشایی‌شده را به رشتهٔ
 * قابل‌ارسال تبدیل کند. طول ≤۱۲ ⇒ کامل ماسک؛ طول بیشتر ⇒ ۴ کاراکتر اول + ۸ ستاره + ۴ کاراکتر آخر.
 */
export function maskSmsApiKey(value: string): string {
  if (value.length <= 12) {
    return '*'.repeat(value.length)
  }
  return `${value.slice(0, 4)}${'*'.repeat(8)}${value.slice(-4)}`
}
