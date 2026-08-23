import { AesGcmService } from '@atlas/crypto';
import type { Site } from '@prisma/kalapix-client';

// Must match the envKey/devFallback used when these fields were encrypted
// (services/kalapix-api/scripts/migrate-from-sqlite.ts) — a mismatch here
// doesn't error loudly, it just fails GCM auth-tag verification.
const aes = new AesGcmService({
  envKey: 'ATLAS_ENCRYPTION_KEY',
  devFallback: 'kalapix-migration-dev-key',
});

export type DecryptedSiteCredentials = {
  wpUrl: string;
  wcKey: string;
  wcSecret: string;
  wpUser: string;
  wpAppPassword: string;
};

export function decryptSiteCredentials(site: Site): DecryptedSiteCredentials {
  return {
    wpUrl: site.wpUrl,
    wcKey: site.wcKey,
    wcSecret: site.wcSecret ? aes.decrypt(site.wcSecret) : '',
    wpUser: site.wpUser,
    wpAppPassword: site.wpAppPassword ? aes.decrypt(site.wpAppPassword) : '',
  };
}
