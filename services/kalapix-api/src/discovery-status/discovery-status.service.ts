import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * وضعیت pause حلقهٔ کشف دامنه (docs/kalapix/DOMAIN_DISCOVERY_PILOT_REPORT.md)
 * روی جدول عمومی `processing_state` نگه داشته می‌شود — نه یک جدول اختصاصی
 * جدید، چون این فقط یک پرچم ساده است که هم `discover-source-domains.ts`
 * (کالاپیکس-وورکر) و هم این endpoint باید بتوانند بدون افزودن migration
 * بخوانند/بنویسند.
 */
const STATE_KEY = 'kalapix_discovery_google_pause';

export type DiscoveryPauseState = {
  paused: boolean;
  barcode: string | null;
  viewerUrl: string | null;
  pausedAt: string | null;
  resumedAt: string | null;
};

const DEFAULT_STATE: DiscoveryPauseState = {
  paused: false,
  barcode: null,
  viewerUrl: null,
  pausedAt: null,
  resumedAt: null,
};

@Injectable()
export class DiscoveryStatusService {
  constructor(private readonly prisma: PrismaService) {}

  async getStatus(): Promise<DiscoveryPauseState> {
    const row = await this.prisma.processingState.findUnique({ where: { key: STATE_KEY } });
    if (!row || !row.value) return DEFAULT_STATE;
    try {
      return { ...DEFAULT_STATE, ...(JSON.parse(row.value) as Partial<DiscoveryPauseState>) };
    } catch {
      return DEFAULT_STATE;
    }
  }

  /**
   * حل CAPTCHA در viewer خودش خودکار تشخیص داده می‌شود (worker چک می‌کند
   * صفحه دیگر CAPTCHA نیست) — این endpoint برای وقتی است که اپراتور می‌خواهد
   * بی‌خیال شود: «رد کن» را می‌زند، worker با دیدن `paused=false` بدون حل
   * واقعی هم بارکد فعلی را رها می‌کند و می‌رود سراغ بعدی.
   */
  async resume(): Promise<DiscoveryPauseState> {
    const current = await this.getStatus();
    const next: DiscoveryPauseState = { ...current, paused: false, resumedAt: new Date().toISOString() };
    await this.prisma.processingState.upsert({
      where: { key: STATE_KEY },
      create: { key: STATE_KEY, value: JSON.stringify(next) },
      update: { value: JSON.stringify(next) },
    });
    return next;
  }
}
