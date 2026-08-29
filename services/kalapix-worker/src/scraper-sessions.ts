import { SessionStore, type ScraperSessionRepo } from '@atlas/scraper';
import { prisma } from './prisma';

/**
 * Real `prisma.scraperSession`-backed adapter for `@atlas/scraper`'s
 * `SessionStore` — replaces Python's `_load_firefox_cookies()` host mount.
 * Cookies are seeded via kalapix-api's admin reset/reseed endpoint
 * (`services/kalapix-api/src/scraper-sessions/`); this repo only reads/touches
 * them from the worker side.
 */
const repo: ScraperSessionRepo = {
  async findByDomain(domain) {
    const row = await prisma.scraperSession.findUnique({
      where: { domain_tenantId: { domain, tenantId: 'default' } },
    });
    if (!row) return null;
    return { domain: row.domain, cookiesEnc: row.cookiesEnc, status: row.status };
  },
  async upsert(domain, cookiesEnc) {
    await prisma.scraperSession.upsert({
      where: { domain_tenantId: { domain, tenantId: 'default' } },
      create: { domain, cookiesEnc, status: 'active' },
      update: { cookiesEnc, status: 'active' },
    });
  },
  async touch(domain) {
    await prisma.scraperSession
      .update({
        where: { domain_tenantId: { domain, tenantId: 'default' } },
        data: { lastUsedAt: new Date() },
      })
      .catch(() => {
        // best-effort — a missing row here just means nothing to touch
      });
  },
};

// Must match the envKey/devFallback used everywhere else at-rest secrets are
// encrypted: services/kalapix-api/src/sites/site-credentials.util.ts and
// services/kalapix-api/src/scraper-sessions/scraper-session-crypto.util.ts.
export const scraperSessionStore = new SessionStore(repo, {
  envKey: 'ATLAS_ENCRYPTION_KEY',
  devFallback: 'kalapix-migration-dev-key',
});
