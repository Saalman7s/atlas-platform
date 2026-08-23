import { AesGcmService } from '@atlas/crypto';
import type { Site } from '@prisma/kalapix-client';

// Must match the envKey/devFallback used everywhere else these fields are
// touched: services/kalapix-api/scripts/migrate-from-sqlite.ts and
// services/kalapix-worker/src/sync/site-credentials.ts.
export const siteCrypto = new AesGcmService({
  envKey: 'ATLAS_ENCRYPTION_KEY',
  devFallback: 'kalapix-migration-dev-key',
});

export function encryptSecret(value: string | undefined): string {
  return value ? siteCrypto.encrypt(value) : '';
}

export function decryptSecret(value: string): string {
  return value ? siteCrypto.decrypt(value) : '';
}

/** Strips ciphertext from API responses, replacing it with a masked hint. */
export function toSitePublic(site: Site) {
  const { wcSecret, wpAppPassword, ...rest } = site;
  return {
    ...rest,
    wcSecretMasked: wcSecret ? siteCrypto.mask(decryptSecret(wcSecret)) : '',
    wpAppPasswordMasked: wpAppPassword ? siteCrypto.mask(decryptSecret(wpAppPassword)) : '',
  };
}
