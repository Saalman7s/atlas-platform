import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
// Prefix marks a value as ciphertext so legacy plaintext rows can be told apart.
const ENCRYPTED_PREFIX = 'encv1:';

type AesGcmOptions = {
  /** Environment variable name that holds the encryption secret. */
  envKey: string;
  /** Fallback secret used when envKey is unset (dev-only, logs a warning). */
  devFallback?: string;
};

@Injectable()
export class AesGcmService {
  private readonly logger = new Logger(AesGcmService.name);
  private readonly key: Buffer;

  constructor(options: AesGcmOptions) {
    const secret = process.env[options.envKey];
    if (!secret) {
      const fallback = options.devFallback ?? 'atlas-dev-insecure-default-key';
      this.logger.warn(
        `${options.envKey} تنظیم نشده؛ از مقدار توسعه‌ای پیش‌فرض (ناامن) استفاده می‌شود.`,
      );
      this.key = createHash('sha256').update(fallback).digest();
    } else {
      this.key = createHash('sha256').update(secret).digest();
    }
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
