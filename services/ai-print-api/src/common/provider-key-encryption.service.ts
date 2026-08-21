import { Injectable } from '@nestjs/common';
import { AesGcmService } from '@atlas/crypto';

/**
 * Encrypts/decrypts provider API keys at rest (AES-256-GCM).
 * Delegates to @atlas/crypto with the service-specific env var name.
 */
@Injectable()
export class ProviderKeyEncryptionService {
  private readonly aes: AesGcmService;

  constructor() {
    this.aes = new AesGcmService({
      envKey: 'AIPP_ENCRYPTION_KEY',
      devFallback: 'aipp-dev-insecure-default-key',
    });
  }

  encrypt(plaintext: string): string {
    return this.aes.encrypt(plaintext);
  }

  decrypt(value: string): string {
    return this.aes.decrypt(value);
  }

  isEncrypted(value: string): boolean {
    return this.aes.isEncrypted(value);
  }

  mask(plaintext: string): string {
    return this.aes.mask(plaintext);
  }
}
