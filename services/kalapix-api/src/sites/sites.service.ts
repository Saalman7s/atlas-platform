import { Injectable, NotFoundException } from '@nestjs/common';
import { WooCommerceClient, WordPressClient } from '@atlas/woocommerce';
import { PrismaService } from '../prisma/prisma.service';
import { QueuesService } from '../queues/queues.service';
import { QUEUE_SYNC } from '../queues/queues.constants';
import { CreateSiteDto } from './dto/create-site.dto';
import { UpdateSiteDto } from './dto/update-site.dto';
import { decryptSecret, encryptSecret, toSitePublic } from './site-credentials.util';
import { importStoreExcel } from './import-store-excel';

type UploadedImageFile = { buffer: Buffer; mimetype: string; originalname: string };

@Injectable()
export class SitesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queues: QueuesService,
  ) {}

  async create(dto: CreateSiteDto) {
    let wpUrl = dto.wpUrl.replace(/\/+$/, '');
    if (!/^https?:\/\//.test(wpUrl)) wpUrl = `https://${wpUrl}`;

    const site = await this.prisma.site.create({
      data: {
        name: dto.name,
        domain: dto.domain,
        wpUrl,
        wcKey: dto.wcKey ?? '',
        wcSecret: encryptSecret(dto.wcSecret),
        wpUser: dto.wpUser ?? '',
        wpAppPassword: encryptSecret(dto.wpAppPassword),
        skuSource: dto.skuSource ?? 'code',
      },
    });
    await this.prisma.operationLog.create({
      data: { action: 'site_add', target: site.name, status: 'ok', details: `id=${site.id}`, siteId: site.id },
    });
    return toSitePublic(site);
  }

  async list() {
    const sites = await this.prisma.site.findMany({ orderBy: { id: 'asc' } });
    return sites.map(toSitePublic);
  }

  async findOne(id: number) {
    const site = await this.getSiteOrThrow(id);
    return toSitePublic(site);
  }

  async update(id: number, dto: UpdateSiteDto) {
    await this.getSiteOrThrow(id);
    const site = await this.prisma.site.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.domain !== undefined ? { domain: dto.domain } : {}),
        ...(dto.wpUrl !== undefined ? { wpUrl: dto.wpUrl.replace(/\/+$/, '') } : {}),
        ...(dto.wcKey !== undefined ? { wcKey: dto.wcKey } : {}),
        ...(dto.wcSecret !== undefined ? { wcSecret: encryptSecret(dto.wcSecret) } : {}),
        ...(dto.wpUser !== undefined ? { wpUser: dto.wpUser } : {}),
        ...(dto.wpAppPassword !== undefined ? { wpAppPassword: encryptSecret(dto.wpAppPassword) } : {}),
        ...(dto.skuSource !== undefined ? { skuSource: dto.skuSource } : {}),
      },
    });
    await this.prisma.operationLog.create({
      data: { action: 'site_update', target: site.name, status: 'ok', details: JSON.stringify(dto), siteId: site.id },
    });
    return toSitePublic(site);
  }

  /** Port of site_manager.py's test_connection(). */
  async testConnection(id: number) {
    const site = await this.getSiteOrThrow(id);
    const result = {
      wc: { ok: false, msg: 'تنظیم نشده' },
      wp: { ok: false, msg: 'تنظیم نشده' },
    };

    if (site.wcKey && site.wcSecret) {
      const wc = new WooCommerceClient({
        wpUrl: site.wpUrl,
        wcKey: site.wcKey,
        wcSecret: decryptSecret(site.wcSecret),
      });
      result.wc = await wc.testConnection();
    }

    if (site.wpUser && site.wpAppPassword) {
      const wp = new WordPressClient({
        wpUrl: site.wpUrl,
        wpUser: site.wpUser,
        wpAppPassword: decryptSecret(site.wpAppPassword),
      });
      result.wp = await wp.testConnection();
    }

    await this.prisma.operationLog.create({
      data: {
        action: 'site_test',
        target: site.name,
        status: result.wc.ok || result.wp.ok ? 'ok' : 'fail',
        details: JSON.stringify(result),
        siteId: site.id,
      },
    });
    return result;
  }

  /** Enqueues a full-site sync — the 'sync-site' job fans out one
   * 'sync-product' job per store_product in services/kalapix-worker. */
  async enqueueSiteSync(siteId: number): Promise<{ ok: boolean; jobId: string | undefined }> {
    await this.getSiteOrThrow(siteId);
    const job = await this.queues
      .getQueue(QUEUE_SYNC)
      .add('sync-site', { siteId }, { jobId: `sync-site-${siteId}-${Date.now()}` });
    return { ok: true, jobId: job.id };
  }

  /** Port of sync_engine.py's detect_outdated() — marks 'uploaded' rows
   * whose image has a newer version than what was synced as 'outdated'. */
  async markOutdated(siteId: number): Promise<{ ok: boolean; marked: number }> {
    await this.getSiteOrThrow(siteId);
    const rows = await this.prisma.$queryRaw<{ id: number }[]>`
      SELECT ss.id
      FROM sync_statuses ss
      JOIN images i ON i.id = ss."imageId"
      WHERE ss."siteId" = ${siteId} AND ss.status = 'uploaded' AND i."imageVersion" > ss."syncedVersion"
    `;
    if (rows.length > 0) {
      await this.prisma.syncStatus.updateMany({
        where: { id: { in: rows.map((r) => r.id) } },
        data: { status: 'outdated' },
      });
    }
    return { ok: true, marked: rows.length };
  }

  /**
   * Port of sync_engine.py's reset_timeout_failures() — adapted to this
   * port's write-time error classification (services/kalapix-worker/src/
   * sync/error-classify.ts), where a transient network failure is recorded
   * as status='timeout' directly rather than as 'failed' with matching text.
   */
  async resetTimeouts(siteId: number): Promise<{ ok: boolean; reset: number }> {
    await this.getSiteOrThrow(siteId);
    const { count } = await this.prisma.syncStatus.updateMany({
      where: { siteId, status: 'timeout' },
      data: { status: 'pending', errorMessage: '' },
    });
    return { ok: true, reset: count };
  }

  /** Enqueues a WooCommerce reconciliation pass — pages through every WC
   * product, so it runs in services/kalapix-worker rather than blocking
   * the API request (port of sync_engine.py's pre_check_wc_images()). */
  async enqueuePreCheck(siteId: number): Promise<{ ok: boolean; jobId: string | undefined }> {
    await this.getSiteOrThrow(siteId);
    const job = await this.queues
      .getQueue(QUEUE_SYNC)
      .add('pre-check', { siteId }, { jobId: `pre-check-${siteId}-${Date.now()}` });
    return { ok: true, jobId: job.id };
  }

  /** Port of placeholder_manager.py's set_site_placeholder_bytes(). */
  async setPlaceholder(siteId: number, file: UploadedImageFile) {
    const site = await this.getSiteOrThrow(siteId);
    if (!site.wpUser || !site.wpAppPassword) {
      return { ok: false, error: 'WordPress Application Password تنظیم نشده' };
    }

    const wp = new WordPressClient({
      wpUrl: site.wpUrl,
      wpUser: site.wpUser,
      wpAppPassword: decryptSecret(site.wpAppPassword),
    });

    const ext = (file.originalname.match(/\.[^.]+$/)?.[0] ?? '.png').toLowerCase();
    let media;
    try {
      media = await wp.uploadMedia(file.buffer, `placeholder-${site.id}${ext}`, `Placeholder - ${site.name}`);
    } catch (e) {
      await this.prisma.operationLog.create({
        data: {
          action: 'placeholder_set',
          target: site.name,
          status: 'fail',
          details: e instanceof Error ? e.message : String(e),
          siteId: site.id,
        },
      });
      return { ok: false, error: `آپلود به وردپرس ناموفق: ${e instanceof Error ? e.message : String(e)}` };
    }

    const result = { ok: true, mediaId: media.id, url: media.sourceUrl, wcSettingOk: false, error: '' };

    if (site.wcKey && site.wcSecret) {
      try {
        const wc = new WooCommerceClient({
          wpUrl: site.wpUrl,
          wcKey: site.wcKey,
          wcSecret: decryptSecret(site.wcSecret),
        });
        await wc.setPlaceholderImage(media.id);
        result.wcSettingOk = true;
      } catch (e) {
        result.error =
          'عکس آپلود شد اما تنظیم خودکار در ووکامرس ناموفق بود — به‌صورت دستی از ووکامرس > تنظیمات > محصولات تنظیم کنید ' +
          `(${e instanceof Error ? e.message : String(e)})`;
      }
    } else {
      result.error = 'WooCommerce API تنظیم نشده — تنظیم placeholder باید دستی انجام شود';
    }

    await this.prisma.site.update({ where: { id: site.id }, data: { placeholderPath: media.sourceUrl } });
    await this.prisma.operationLog.create({
      data: {
        action: 'placeholder_set',
        target: site.name,
        status: result.wcSettingOk ? 'ok' : 'partial',
        details: `media_id=${media.id} url=${media.sourceUrl}`,
        siteId: site.id,
      },
    });
    return result;
  }

  /** Port of site_manager.py's import_store_excel() — see import-store-excel.ts. */
  async importExcel(siteId: number, file: UploadedImageFile) {
    await this.getSiteOrThrow(siteId);
    return importStoreExcel(this.prisma, siteId, file.buffer);
  }

  private async getSiteOrThrow(id: number) {
    const site = await this.prisma.site.findUnique({ where: { id } });
    if (!site) throw new NotFoundException(`سایت با id=${id} پیدا نشد`);
    return site;
  }
}
