import { AesGcmService } from '@atlas/crypto';
import type { StoredCookie } from './browser';

export type ScraperSessionRecord = {
  domain: string;
  cookiesEnc: string;
  status: string;
};

/**
 * Minimal repository contract a consumer implements against its own Prisma
 * client (kalapix-worker adapts `prisma.scraperSession`). Kept
 * domain-agnostic on purpose — this package has no Prisma dependency of its
 * own, per the platform rule that core packages stay free of any single
 * app's schema.
 */
export type ScraperSessionRepo = {
  findByDomain(domain: string): Promise<ScraperSessionRecord | null>;
  upsert(domain: string, cookiesEnc: string): Promise<void>;
  touch(domain: string): Promise<void>;
};

export type SessionStoreOptions = {
  envKey: string;
  devFallback?: string;
};

/**
 * Encrypted cookie/header storage — replaces Python's `_load_firefox_cookies()`
 * host `cookies.sqlite` mount. Cookies are stored per-domain as an
 * `encv1:`-prefixed JSON blob (same `@atlas/crypto` convention as
 * `Site.wcSecret`/`wpAppPassword`).
 */
export class SessionStore {
  private readonly crypto: AesGcmService;

  constructor(
    private readonly repo: ScraperSessionRepo,
    options: SessionStoreOptions,
  ) {
    this.crypto = new AesGcmService(options);
  }

  async load(domain: string): Promise<StoredCookie[] | null> {
    const record = await this.repo.findByDomain(domain);
    if (!record || record.status !== 'active' || !record.cookiesEnc) return null;
    const json = this.crypto.decrypt(record.cookiesEnc);
    try {
      const cookies = JSON.parse(json) as StoredCookie[];
      await this.repo.touch(domain);
      return cookies;
    } catch {
      return null;
    }
  }

  async save(domain: string, cookies: StoredCookie[]): Promise<void> {
    const encrypted = this.crypto.encrypt(JSON.stringify(cookies));
    await this.repo.upsert(domain, encrypted);
  }
}
