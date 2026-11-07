// lib/ai/crypto.ts
//
// AES-256-GCM for `WorkspaceAiTenantLink.apiTokenEnc` (card 9). No crypto
// helper exists for this in smart-org — `@atlas/crypto`'s `AesGcmService`
// (`packages/core/crypto/src/aes-gcm.service.ts`) does exactly this, but it
// is `@Injectable()`-decorated for NestJS DI and is not a dependency of this
// app (and `package.json` is not this card's to edit — see the card's
// explicit instruction to implement this with `node:crypto` instead of
// importing it).
//
// The wire format is deliberately copied byte-for-byte from that service
// (`encv1:<ivHex>:<authTagHex>:<ciphertextHex>`) rather than invented fresh,
// so a ciphertext produced by either implementation is readable by the
// other if the two are ever unified later.
//
// 🔴 Never hold a decrypted token in a module-level variable, return it in
// an HTTP response, or log it. Callers must decrypt, use immediately, and
// let the value fall out of scope.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12
const ENCRYPTED_PREFIX = 'encv1:'
const DEV_FALLBACK_SECRET = 'smart-org-dev-insecure-default-key-do-not-use-in-prod'

function deriveKey(): Buffer {
  const secret = process.env.SMART_ORG_AI_TOKEN_ENC_KEY
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'lib/ai/crypto: SMART_ORG_AI_TOKEN_ENC_KEY تنظیم نشده — در production رمزنگاری توکن تنانت ai-hub اجباری است.',
      )
    }
    console.warn(
      '[lib/ai/crypto] SMART_ORG_AI_TOKEN_ENC_KEY تنظیم نشده؛ از مقدار توسعه‌ای پیش‌فرض (ناامن) استفاده می‌شود.',
    )
    return createHash('sha256').update(DEV_FALLBACK_SECRET).digest()
  }
  return createHash('sha256').update(secret).digest()
}

/** Encrypts a plaintext tenant API token for storage in `apiTokenEnc`. */
export function encryptTenantToken(plaintext: string): string {
  const key = deriveKey()
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, key, iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()
  return `${ENCRYPTED_PREFIX}${iv.toString('hex')}:${authTag.toString('hex')}:${ciphertext.toString('hex')}`
}

/**
 * Decrypts a `WorkspaceAiTenantLink.apiTokenEnc` value. Throws on anything
 * that isn't the `encv1:` format — there is no legacy plaintext fallback
 * here (unlike `@atlas/crypto`'s service) because this column has no
 * pre-encryption history to be backward-compatible with.
 */
export function decryptTenantToken(value: string): string {
  if (!value.startsWith(ENCRYPTED_PREFIX)) {
    throw new Error('lib/ai/crypto: مقدار داده‌شده به فرمت encv1: رمزنگاری نشده است.')
  }
  const [ivHex, authTagHex, ciphertextHex] = value.slice(ENCRYPTED_PREFIX.length).split(':')
  if (!ivHex || !authTagHex || !ciphertextHex) {
    throw new Error('lib/ai/crypto: قالب رمزنگاری‌شده نامعتبر است.')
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
