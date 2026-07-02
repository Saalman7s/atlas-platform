import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { Injectable, Logger } from '@nestjs/common';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
// Prefix marks a value as ciphertext produced by this service, so legacy
// plaintext rows (pre-S4-1) can be told apart during the data migration.
const ENCRYPTED_PREFIX = 'encv1:';

/**
 * Encrypts/decrypts provider API keys at rest (AES-256-GCM).
 * Key comes from AIPP_ENCRYPTION_KEY (any length/format — hashed with
 * SHA-256 to a fixed 32-byte key so operators don't need to generate
 * a hex key by hand).
 */
@Injectable()
export class ProviderKeyEncryptionService {
  private readonly logger = new Logger(ProviderKeyEncryptionService.name);
  private readonly key: Buffer;

  constructor() {
    const secret = process.env['AIPP_ENCRYPTION_KEY'];
    if (!secret) {
      this.logger.warn(
        'AIPP_ENCRYPTION_KEY تنظیم نشده؛ از مقدار توسعه‌ی پیش‌فرض (ناامن) استفاده می‌شود.',
      );
    }
    this.key = createHash('sha256').update(secret ?? 'aipp-dev-insecure-default-key').digest();
  }

  encrypt(plaintext: string): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.key, iv);
    const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return `${ENCRYPTED_PREFIX}${iv.toString('hex')}:${authTag.toString('hex')}:${ciphertext.toString('hex')}`;
  }

  decrypt(value: string): string {
    if (!this.isEncrypted(value)) {
      return value;
    }
    const [ivHex, authTagHex, ciphertextHex] = value.slice(ENCRYPTED_PREFIX.length).split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const ciphertext = Buffer.from(ciphertextHex, 'hex');
    const decipher = createDecipheriv(ALGORITHM, this.key, iv);
    decipher.setAuthTag(authTag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return plaintext.toString('utf8');
  }

  isEncrypted(value: string): boolean {
    return value.startsWith(ENCRYPTED_PREFIX);
  }

  /** Masked form for API responses / UI — the raw key never leaves the server. */
  mask(plaintext: string): string {
    if (plaintext.length <= 12) {
      return '*'.repeat(plaintext.length);
    }
    return `${plaintext.slice(0, 8)}${'*'.repeat(16)}${plaintext.slice(-4)}`;
  }
}
