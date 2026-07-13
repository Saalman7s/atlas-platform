import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { ProviderKeyEncryptionService } from '../common/provider-key-encryption.service';

const GLOBAL_RATE_KEY = 'usd_toman';
const tenantRateKey = (tenantId: string) => `usd_toman:tenant:${tenantId}`;

export type EffectiveRate = {
  rateToman: number;
  source: 'tenant-manual' | 'tenant-api' | 'api' | 'manual' | 'fallback-default';
  updatedAt: Date | null;
};

type ApiFetchConfig = {
  apiUrl: string;
  apiHeader?: string | null;
  jsonPath?: string | null;
};

/**
 * Single source of truth for the USD→Toman rate used by PricingService.
 * Resolution order (see [[getEffectiveRate]]):
 *   1. Tenant.manualUsdToTomanRate (set from the WP plugin settings page)
 *   2. the tenant's own exchange-rate API config (Tenant.exchangeRateApiUrl/...),
 *      auto-refreshed 3x/day by [[scheduledRefresh]] alongside the global rate
 *   3. the platform-wide ExchangeRate row, auto-refreshed 3x/day by [[refreshFromApi]]
 *   4. AIPP_FALLBACK_USD_TOMAN_RATE / a hardcoded placeholder, so pricing
 *      never throws just because nobody has configured a rate yet.
 */
@Injectable()
export class ExchangeRateService implements OnModuleInit {
  private readonly logger = new Logger(ExchangeRateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: ProviderKeyEncryptionService,
  ) {}

  async onModuleInit(): Promise<void> {
    const existing = await this.prisma.exchangeRate.findUnique({
      where: { key: GLOBAL_RATE_KEY },
    });
    // Don't block startup on an external API call; just make sure a row
    // exists so getEffectiveRate() has something to read immediately.
    if (!existing) {
      await this.refreshFromApi();
    }
  }

  /** Runs at 06:00, 14:00, and 22:00 server time — 3x/day per the product decision. */
  @Cron('0 6,14,22 * * *')
  async scheduledRefresh(): Promise<void> {
    await this.refreshFromApi();

    const tenants = await this.prisma.tenant.findMany({
      where: { exchangeRateApiUrl: { not: null } },
      select: { id: true },
    });
    for (const tenant of tenants) {
      await this.refreshTenantRate(tenant.id);
    }
  }

  async getEffectiveRate(tenantId?: string): Promise<EffectiveRate> {
    if (tenantId) {
      const tenant = await this.prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { manualUsdToTomanRate: true, exchangeRateApiUrl: true },
      });
      if (tenant?.manualUsdToTomanRate) {
        return {
          rateToman: tenant.manualUsdToTomanRate,
          source: 'tenant-manual',
          updatedAt: null,
        };
      }

      if (tenant?.exchangeRateApiUrl) {
        const tenantRate = await this.prisma.exchangeRate.findUnique({
          where: { key: tenantRateKey(tenantId) },
        });
        if (tenantRate) {
          return {
            rateToman: tenantRate.rateToman,
            source: 'tenant-api',
            updatedAt: tenantRate.updatedAt,
          };
        }
        // No cached value yet (e.g. config just saved) — fetch inline once so
        // the tenant doesn't fall back to the global rate for a full cron cycle.
        const fetched = await this.refreshTenantRate(tenantId);
        if (fetched) {
          return fetched;
        }
      }
    }

    const global = await this.prisma.exchangeRate.findUnique({
      where: { key: GLOBAL_RATE_KEY },
    });
    if (global) {
      return {
        rateToman: global.rateToman,
        source: global.source as EffectiveRate['source'],
        updatedAt: global.updatedAt,
      };
    }

    const fallback = Number(process.env['AIPP_FALLBACK_USD_TOMAN_RATE'] ?? 0);
    return {
      // Deliberately no confident hardcoded number here — Toman/USD moves
      // too fast to bake a "real" rate into source. Operators must set
      // AIPP_FALLBACK_USD_TOMAN_RATE or configure the rate via the plugin
      // until the first successful API refresh lands.
      rateToman: fallback > 0 ? fallback : 1,
      source: 'fallback-default',
      updatedAt: null,
    };
  }

  async setManualRate(tenantId: string, rateToman: number | null): Promise<void> {
    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: { manualUsdToTomanRate: rateToman },
    });
  }

  /**
   * Fetches the USD→Toman rate from a configurable external API and
   * upserts the global ExchangeRate row. Deliberately generic (URL +
   * dot-path into the JSON response) instead of hardcoding one vendor,
   * since there's no single standard "rate API" for Toman and the
   * operator's existing subscription (navasan/brsapi/alanchand/...)
   * determines the exact response shape.
   */
  async refreshFromApi(): Promise<EffectiveRate | null> {
    const apiUrl = process.env['AIPP_EXCHANGE_RATE_API_URL'];
    if (!apiUrl) {
      this.logger.warn(
        'AIPP_EXCHANGE_RATE_API_URL تنظیم نشده — بروزرسانی خودکار نرخ دلار غیرفعال است.',
      );
      return null;
    }

    const result = await this.fetchRate({
      apiUrl,
      apiHeader: process.env['AIPP_EXCHANGE_RATE_API_HEADER'],
      jsonPath: process.env['AIPP_EXCHANGE_RATE_API_JSON_PATH'] ?? 'usd.value',
    });
    if (!result.ok) {
      this.logger.error(
        `بروزرسانی نرخ دلار از API ناموفق بود؛ آخرین مقدار ذخیره‌شده همچنان استفاده می‌شود. ${result.message}`,
      );
      return null;
    }

    const saved = await this.prisma.exchangeRate.upsert({
      where: { key: GLOBAL_RATE_KEY },
      create: { key: GLOBAL_RATE_KEY, rateToman: result.rateToman, source: 'api' },
      update: { rateToman: result.rateToman, source: 'api' },
    });

    this.logger.log(`نرخ دلار بروزرسانی شد: ${result.rateToman} تومان (منبع: API)`);
    return { rateToman: saved.rateToman, source: 'api', updatedAt: saved.updatedAt };
  }

  /** Same as [[refreshFromApi]] but for a single tenant's own API config. */
  async refreshTenantRate(tenantId: string): Promise<EffectiveRate | null> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { exchangeRateApiUrl: true, exchangeRateApiHeader: true, exchangeRateApiJsonPath: true },
    });
    if (!tenant?.exchangeRateApiUrl) {
      return null;
    }

    const result = await this.fetchRate({
      apiUrl: tenant.exchangeRateApiUrl,
      apiHeader: tenant.exchangeRateApiHeader
        ? this.encryption.decrypt(tenant.exchangeRateApiHeader)
        : null,
      jsonPath: tenant.exchangeRateApiJsonPath,
    });
    if (!result.ok) {
      this.logger.error(
        `بروزرسانی نرخ دلار تننت ${tenantId} ناموفق بود: ${result.message}`,
      );
      return null;
    }

    const key = tenantRateKey(tenantId);
    const saved = await this.prisma.exchangeRate.upsert({
      where: { key },
      create: { key, rateToman: result.rateToman, source: 'tenant-api' },
      update: { rateToman: result.rateToman, source: 'tenant-api' },
    });
    return { rateToman: saved.rateToman, source: 'tenant-api', updatedAt: saved.updatedAt };
  }

  /** Fetches + validates without persisting — used by the "تست اتصال" button in the UI. */
  async testConnection(
    config: ApiFetchConfig,
  ): Promise<{ ok: boolean; message: string; rateToman?: number }> {
    const result = await this.fetchRate(config);
    if (!result.ok) {
      return { ok: false, message: result.message };
    }
    return { ok: true, message: `اتصال موفق بود: ${result.rateToman} تومان`, rateToman: result.rateToman };
  }

  private async fetchRate(
    config: ApiFetchConfig,
  ): Promise<{ ok: true; rateToman: number } | { ok: false; message: string }> {
    try {
      const headers: Record<string, string> = {};
      if (config.apiHeader) {
        const separatorIndex = config.apiHeader.indexOf(':');
        if (separatorIndex > 0) {
          headers[config.apiHeader.slice(0, separatorIndex).trim()] =
            config.apiHeader.slice(separatorIndex + 1).trim();
        }
      }

      const response = await fetch(config.apiUrl, {
        headers,
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const body = (await response.json()) as unknown;
      const jsonPath = config.jsonPath || 'usd.value';
      const rawValue = this.readJsonPath(body, jsonPath);
      const rateToman = Math.round(Number(rawValue));

      if (!Number.isFinite(rateToman) || rateToman <= 0) {
        // Dump the actual response shape in the error so a bad jsonPath is
        // self-diagnosing from the logs instead of requiring a manual curl
        // against the vendor's API.
        throw new Error(
          `Invalid rate extracted at path "${jsonPath}": ${JSON.stringify(rawValue)}. ` +
            `Full response: ${JSON.stringify(body).slice(0, 500)}`,
        );
      }

      return { ok: true, rateToman };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : String(error) };
    }
  }

  private readJsonPath(source: unknown, path: string): unknown {
    return path
      .split('.')
      .reduce<unknown>(
        (acc, key) =>
          acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[key] : undefined,
        source,
      );
  }
}
