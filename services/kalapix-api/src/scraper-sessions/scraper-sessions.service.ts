import { Injectable, NotFoundException } from '@nestjs/common';
import { SessionStore, type ScraperSessionRepo } from '@atlas/scraper/dist/session-store';
import { PrismaService } from '../prisma/prisma.service';

/** Kept local — importing `@atlas/scraper`'s package root would pull in its
 *  Playwright peer dependency, which kalapix-api's (non-Playwright) image
 *  deliberately does not install. Must match `services/kalapix-worker/src/scraper-sessions.ts`'s `StoredCookie`. */
export type StoredCookie = { name: string; value: string; domain: string; path: string };

@Injectable()
export class ScraperSessionsService {
  private readonly store: SessionStore;

  constructor(private readonly prisma: PrismaService) {
    const repo: ScraperSessionRepo = {
      findByDomain: async (domain) => {
        const row = await this.prisma.scraperSession.findUnique({
          where: { domain_tenantId: { domain, tenantId: 'default' } },
        });
        return row ? { domain: row.domain, cookiesEnc: row.cookiesEnc, status: row.status } : null;
      },
      upsert: async (domain, cookiesEnc) => {
        await this.prisma.scraperSession.upsert({
          where: { domain_tenantId: { domain, tenantId: 'default' } },
          create: { domain, cookiesEnc, status: 'active' },
          update: { cookiesEnc, status: 'active' },
        });
      },
      touch: async () => {
        // admin surface never "uses" a session, only seeds/resets it
      },
    };
    // Must match services/kalapix-worker/src/scraper-sessions.ts —
    // both sides encrypt/decrypt the same `scraper_sessions.cookiesEnc` rows.
    this.store = new SessionStore(repo, {
      envKey: 'ATLAS_ENCRYPTION_KEY',
      devFallback: 'kalapix-migration-dev-key',
    });
  }

  /** List all stored sessions, without ever exposing the encrypted cookie blob. */
  async list() {
    const rows = await this.prisma.scraperSession.findMany({
      orderBy: { domain: 'asc' },
    });
    return rows.map((row) => ({
      domain: row.domain,
      status: row.status,
      hasCookies: row.cookiesEnc.length > 0,
      lastUsedAt: row.lastUsedAt,
      updatedAt: row.updatedAt,
    }));
  }

  /** Reseed a domain's cookies (e.g. exported from a human-solved captcha/login) — reactivates it. */
  async reseed(domain: string, cookies: StoredCookie[]) {
    await this.store.save(domain, cookies);
    return { domain, status: 'active', cookieCount: cookies.length };
  }

  /** Revoke a domain's stored session — the worker falls back to cookie-less requests. */
  async reset(domain: string) {
    const row = await this.prisma.scraperSession.findUnique({
      where: { domain_tenantId: { domain, tenantId: 'default' } },
    });
    if (!row) throw new NotFoundException(`No stored session for domain "${domain}"`);
    await this.prisma.scraperSession.update({
      where: { domain_tenantId: { domain, tenantId: 'default' } },
      data: { status: 'revoked', cookiesEnc: '' },
    });
    return { domain, status: 'revoked' };
  }
}
